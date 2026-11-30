use std::collections::BTreeMap;

use axum::{
  Extension, Json, Router,
  extract::State,
  middleware,
  response::IntoResponse,
  routing::{delete, get, patch, post},
};
use r2s_bucket::{
  Bucket,
  game::{GameBucket, Milestone, Milestones},
};
use r2s_database::{challenge, challenge_milestone, game, user::Permission};
use r2s_migrator::Database;
use r2s_queue::Queue;
use sea_orm::{DatabaseTransaction, TransactionTrait};
use tower_http::request_id::RequestId;
use validator::Validate;

use super::layout;
use crate::{
  middleware::{
    auth::{self, Token},
    data,
  },
  traits::{GlobalState, ResponseError},
  worker::game::{SCOREBOARD_TOPIC, ScoreMaintenance},
};

pub fn router(state: &GlobalState) -> Router<GlobalState> {
  Router::new()
    .nest(
      "/{challenge_milestone}",
      Router::new()
        .route("/", patch(update_milestone).delete(delete_milestone))
        .route_layer(middleware::from_fn_with_state(
          state.clone(),
          data::prepare_data!(challenge_milestone, false, id, name),
        )),
    )
    .route("/all", delete(delete_milestones))
    .route("/", post(create_milestone))
    .route_layer(middleware::from_fn_with_state(
      state.clone(),
      auth::game_admin_required,
    ))
    .route("/", get(get_milestones))
    .route_layer(middleware::from_fn_with_state(
      state.clone(),
      auth::game_access_required,
    ))
    .route_layer(middleware::from_fn(auth::permission_required_all!(
      Permission::Basic,
      Permission::Verified
    )))
}

pub(super) async fn get_milestones(
  State(ref db): State<Database>, Extension(game): Extension<game::Model>,
) -> Result<impl IntoResponse, ResponseError> {
  let milestones = challenge_milestone::get_list(&db.conn, game.id).await?;
  Ok(Json(milestones))
}

pub(super) async fn create_milestone(
  State(ref db): State<Database>, State(bucket): State<Bucket>, State(queue): State<Queue>,
  Extension(token): Extension<Token>, Extension(trace): Extension<RequestId>,
  Extension(game): Extension<game::Model>, Json(milestone): Json<challenge_milestone::Model>,
) -> Result<impl IntoResponse, crate::traits::ResponseError> {
  milestone.validate()?;
  let txn = db.conn.begin().await?;
  challenge::resolve_prerequisites(&txn, game.id, None, &milestone.prerequisites).await?;
  if challenge_milestone::is_name_taken(&txn, game.id, None, &milestone.name).await? {
    return Err(ResponseError::Conflict(format!(
      "milestone {} already exists in this game",
      milestone.name
    )));
  }
  let milestone = challenge_milestone::create(
    &txn,
    challenge_milestone::Model {
      id: 0,
      game_id: game.id,
      ..milestone
    },
  )
  .await?;
  commit_milestones(
    txn,
    &bucket,
    &game,
    &token,
    format!(":sparkles: create milestone {}", milestone.name),
    LayoutChange::None,
  )
  .await?;
  queue
    .publish(
      SCOREBOARD_TOPIC,
      ScoreMaintenance::game(game.id),
      trace.header_value().to_str().unwrap_or("UNKNOWN"),
    )
    .await
    .ok();
  Ok(Json(milestone))
}

/// Rejects the request when the milestone belongs to another game than the one
/// addressed by the URL, mirroring the cross-game guard on challenge routes.
fn ensure_milestone_in_game(
  game: &game::Model, milestone: &challenge_milestone::Model,
) -> Result<(), ResponseError> {
  if milestone.game_id != game.id {
    tracing::warn!(
      milestone_id = milestone.id,
      milestone_game_id = milestone.game_id,
      game_id = game.id,
      "user wants to access cross-game milestone"
    );
    return Err(ResponseError::Forbidden("permission denied".to_owned()));
  }
  Ok(())
}

#[allow(clippy::too_many_arguments)]
pub(super) async fn update_milestone(
  State(ref db): State<Database>, State(bucket): State<Bucket>, State(queue): State<Queue>,
  Extension(token): Extension<Token>, Extension(trace): Extension<RequestId>,
  Extension(game): Extension<game::Model>,
  Extension(prev_milestone): Extension<challenge_milestone::Model>,
  Json(milestone): Json<challenge_milestone::Model>,
) -> Result<impl IntoResponse, crate::traits::ResponseError> {
  ensure_milestone_in_game(&game, &prev_milestone)?;
  milestone.validate()?;
  let txn = db.conn.begin().await?;
  // milestones are not challenges, so the self-reference exclusion of the
  // challenge id space does not apply here
  challenge::resolve_prerequisites(&txn, game.id, None, &milestone.prerequisites).await?;
  if challenge_milestone::is_name_taken(&txn, game.id, Some(prev_milestone.id), &milestone.name)
    .await?
  {
    return Err(ResponseError::Conflict(format!(
      "milestone {} already exists in this game",
      milestone.name
    )));
  }
  let milestone = challenge_milestone::update(
    &txn,
    challenge_milestone::Model {
      id: prev_milestone.id,
      ..milestone
    },
  )
  .await?;
  commit_milestones(
    txn,
    &bucket,
    &game,
    &token,
    format!(":recycle: update milestone {}", milestone.name),
    LayoutChange::Update(milestone.id),
  )
  .await?;
  queue
    .publish(
      SCOREBOARD_TOPIC,
      ScoreMaintenance::game(game.id),
      trace.header_value().to_str().unwrap_or("UNKNOWN"),
    )
    .await
    .ok();
  Ok(Json(milestone))
}

pub(super) async fn delete_milestone(
  State(ref db): State<Database>, State(bucket): State<Bucket>, State(queue): State<Queue>,
  Extension(token): Extension<Token>, Extension(trace): Extension<RequestId>,
  Extension(game): Extension<game::Model>,
  Extension(milestone): Extension<challenge_milestone::Model>,
) -> Result<impl IntoResponse, crate::traits::ResponseError> {
  ensure_milestone_in_game(&game, &milestone)?;
  let txn = db.conn.begin().await?;
  challenge_milestone::delete(&txn, milestone.id).await?;
  commit_milestones(
    txn,
    &bucket,
    &game,
    &token,
    format!(":fire: delete milestone {}", milestone.name),
    LayoutChange::Delete(milestone.id),
  )
  .await?;
  queue
    .publish(
      SCOREBOARD_TOPIC,
      ScoreMaintenance::game(game.id),
      trace.header_value().to_str().unwrap_or("UNKNOWN"),
    )
    .await
    .ok();
  Ok(())
}

/// Removes every milestone of the game.
pub(super) async fn delete_milestones(
  State(ref db): State<Database>, State(bucket): State<Bucket>, State(queue): State<Queue>,
  Extension(token): Extension<Token>, Extension(trace): Extension<RequestId>,
  Extension(game): Extension<game::Model>,
) -> Result<impl IntoResponse, crate::traits::ResponseError> {
  let txn = db.conn.begin().await?;
  challenge_milestone::delete_by_game_id(&txn, game.id).await?;
  commit_milestones(
    txn,
    &bucket,
    &game,
    &token,
    ":fire: delete all milestones".to_owned(),
    LayoutChange::DeleteAll,
  )
  .await?;
  queue
    .publish(
      SCOREBOARD_TOPIC,
      ScoreMaintenance::game(game.id),
      trace.header_value().to_str().unwrap_or("UNKNOWN"),
    )
    .await
    .ok();
  Ok(())
}

enum LayoutChange {
  None,
  Update(i64),
  Delete(i64),
  DeleteAll,
}

async fn commit_milestones(
  txn: DatabaseTransaction, bucket: &Bucket, game: &game::Model, token: &Token, message: String,
  change: LayoutChange,
) -> Result<(), ResponseError> {
  let game_bucket = super::get_game_bucket_mut(bucket, game).await?;
  write_milestones_to_bucket(&txn, &game_bucket, game.id).await?;
  if !matches!(change, LayoutChange::None) {
    let mut map = layout::get_map(&txn, game.id).await?;
    let (export, removed) = match change {
      LayoutChange::None => (false, false),
      // The DB key stays the same for a web rename, but the Git key changes.
      LayoutChange::Update(id) => (map.milestones.contains_key(&id), false),
      LayoutChange::Delete(id) => (false, map.milestones.remove(&id).is_some()),
      LayoutChange::DeleteAll => {
        let removed = !map.milestones.is_empty();
        map.milestones.clear();
        (false, removed)
      }
    };
    if export || removed {
      layout::write_bucket_map(&txn, game.id, &game_bucket, &map).await?;
    }
    if removed {
      game::set_milestone_map(&txn, game.id, map).await?;
    }
  }
  layout::commit_bucket(txn, &game_bucket, token, message).await
}

/// Mirrors the milestones of the game into the `milestones.toml` of the game
/// bucket. Prerequisites are stored as challenge bucket names because
/// challenge ids are not persistent across databases.
async fn write_milestones_to_bucket(
  txn: &DatabaseTransaction, game_bucket: &GameBucket, game_id: i64,
) -> Result<(), ResponseError> {
  let milestones = challenge_milestone::get_list(txn, game_id).await?;
  let challenges: BTreeMap<i64, challenge::Model> = challenge::get_full_list(txn, game_id)
    .await?
    .into_iter()
    .map(|challenge| (challenge.id, challenge))
    .collect();

  let mut bucket_milestones = Vec::with_capacity(milestones.len());
  for milestone in &milestones {
    let mut referenced = Vec::with_capacity(milestone.prerequisites.0.len());
    for &id in &milestone.prerequisites.0 {
      let model = challenges.get(&id).cloned().ok_or_else(|| {
        ResponseError::InternalServerError(format!(
          "milestone {}:{} references challenge {id} without a bucket",
          milestone.id, milestone.name
        ))
      })?;
      referenced.push(model);
    }
    let prerequisites = super::challenge::prerequisite_bucket_names(&referenced)?;
    bucket_milestones.push(Milestone {
      name: milestone.name.clone(),
      description: milestone.description.clone(),
      avatar: milestone.avatar.clone(),
      bonus_score: milestone.bonus_score,
      unlock_limit: milestone.unlock_limit,
      prerequisites,
    });
  }

  game_bucket
    .set_milestones(Milestones {
      milestones: bucket_milestones,
    })
    .await?;
  Ok(())
}
