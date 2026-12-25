use std::{collections::BTreeMap, fmt::Display};

use axum::{
  Extension, Json, Router,
  extract::State,
  middleware,
  routing::{get, patch},
};
use chrono::Utc;
use r2s_bucket::{
  Bucket, BucketError,
  game::{GameBucket, GridPosition as BucketPosition, MilestoneMap as BucketMap},
};
use r2s_database::{
  challenge, challenge_milestone,
  game::{self, GridPosition, MilestoneMap},
  user::Permission,
};
use r2s_migrator::Database;
use sea_orm::{ConnectionTrait, DatabaseTransaction, TransactionTrait};
use serde::Serialize;

use super::sync_error::SyncError;
use crate::{
  middleware::auth::{self, Token, is_game_admin},
  traits::{GlobalState, ResponseError},
};

pub(super) fn router(state: &GlobalState) -> Router<GlobalState> {
  Router::new()
    .route("/", patch(update_layout))
    .route_layer(middleware::from_fn_with_state(
      state.clone(),
      auth::game_admin_required,
    ))
    .route("/", get(get_layout))
    .route_layer(middleware::from_fn_with_state(
      state.clone(),
      auth::game_access_required,
    ))
    .route_layer(middleware::from_fn(auth::permission_required_all!(
      Permission::Basic,
      Permission::Verified
    )))
}

pub(super) async fn get_map(
  db: &impl ConnectionTrait, game_id: i64,
) -> Result<MilestoneMap, ResponseError> {
  game::get(db, game_id)
    .await?
    .map(|game| game.milestone_map)
    .ok_or_else(|| ResponseError::NotFound("game not found".into()))
}

async fn get_layout(
  State(ref db): State<Database>, Extension(token): Extension<Token>,
  Extension(game): Extension<game::Model>,
) -> Result<Json<MilestoneMap>, ResponseError> {
  let mut map = get_map(&db.conn, game.id).await?;
  if map.is_empty() || is_game_admin!(token, game) {
    return Ok(Json(map));
  }

  // Match the challenge list's visibility, never leaking the positions of
  // unreleased and hidden challenges (including unresolved graph placeholders).
  let now = Utc::now();
  if game.start_at > now {
    return Ok(Json(MilestoneMap::default()));
  }
  if !map.challenges.is_empty() {
    let visible = challenge::get_list(&db.conn, game.id, false)
      .await?
      .into_iter()
      .filter(|challenge| challenge.release_at.is_none_or(|time| time < now))
      .map(|challenge| challenge.id)
      .collect::<std::collections::BTreeSet<_>>();
    map.challenges.retain(|id, _| visible.contains(id));
  }
  Ok(Json(map))
}

#[derive(Serialize)]
struct LayoutUpdate {
  layout: MilestoneMap,
  updated: usize,
}

async fn update_layout(
  State(ref db): State<Database>, State(ref bucket): State<Bucket>,
  Extension(token): Extension<Token>, Extension(game): Extension<game::Model>,
  Json(delta): Json<MilestoneMap>,
) -> Result<Json<LayoutUpdate>, ResponseError> {
  let game_bucket = super::get_game_bucket_mut(bucket, &game).await?;
  let txn = db.conn.begin().await?;
  // Read after taking the repo lock. Middleware's game model may be cached,
  // and another administrator may have saved another node in the meantime.
  let mut layout = get_map(&txn, game.id).await?;
  let updated = apply_delta(&mut layout, delta);
  if updated != 0 {
    write_bucket_map(&txn, game.id, &game_bucket, &layout).await?;
    game::set_milestone_map(&txn, game.id, layout.clone()).await?;
    commit_bucket(
      txn,
      &game_bucket,
      &token,
      ":sparkles: update milestone graph layout",
    )
    .await?;
  }

  Ok(Json(LayoutUpdate { layout, updated }))
}

fn apply_delta(layout: &mut MilestoneMap, delta: MilestoneMap) -> usize {
  delta
    .challenges
    .into_iter()
    .filter(|(id, position)| layout.challenges.insert(*id, *position) != Some(*position))
    .count()
    + delta
      .milestones
      .into_iter()
      .filter(|(id, position)| layout.milestones.insert(*id, *position) != Some(*position))
      .count()
}

/// Commit before committing the database, while the caller still holds the
/// same repo lock as Git receive. GameBucket cleans uncommitted writes on drop.
pub(super) async fn commit_bucket(
  txn: DatabaseTransaction, game_bucket: &GameBucket, token: &Token, message: impl AsRef<str>,
) -> Result<(), ResponseError> {
  let old_head = game_bucket.git.get_head().await?;
  game_bucket
    .commit(
      message,
      &token.account,
      format!("{}@private.ret.sh.cn", token.account),
    )
    .await?;
  if let Err(err) = txn.commit().await {
    if let Err(rollback) = game_bucket.git.reset_hard(&old_head).await {
      tracing::error!(error = %rollback, bucket = %game_bucket.name, "failed to roll back layout repository write");
    }
    return Err(err.into());
  }
  Ok(())
}

#[derive(Default)]
struct NodeKeys {
  challenges: BTreeMap<i64, String>,
  milestones: BTreeMap<i64, String>,
}

impl NodeKeys {
  async fn load(db: &impl ConnectionTrait, game_id: i64) -> Result<Self, r2s_database::DbErr> {
    Ok(Self {
      challenges: challenge::get_full_list(db, game_id)
        .await?
        .into_iter()
        .filter_map(|challenge| Some((challenge.id, challenge.bucket?)))
        .collect(),
      milestones: challenge_milestone::get_list(db, game_id)
        .await?
        .into_iter()
        .map(|milestone| (milestone.id, milestone.name))
        .collect(),
    })
  }

  fn encode(&self, map: &MilestoneMap) -> Result<BucketMap, String> {
    let position = |GridPosition { col, row }| BucketPosition { col, row };
    Ok(BucketMap {
      challenges: rekey(&map.challenges, &self.challenges, "challenge ID", position)?,
      milestones: rekey(&map.milestones, &self.milestones, "milestone ID", position)?,
    })
  }

  fn resolve(self, map: &BucketMap) -> Result<MilestoneMap, String> {
    let position = |BucketPosition { col, row }| GridPosition { col, row };
    let invert = |ids: BTreeMap<i64, String>| ids.into_iter().map(|(id, key)| (key, id)).collect();
    Ok(MilestoneMap {
      challenges: rekey(
        &map.challenges,
        &invert(self.challenges),
        "challenge bucket",
        position,
      )?,
      milestones: rekey(
        &map.milestones,
        &invert(self.milestones),
        "milestone name",
        position,
      )?,
    })
  }
}

fn rekey<K: Ord + Display, L: Ord + Clone, V: Copy, W>(
  positions: &BTreeMap<K, V>, keys: &BTreeMap<K, L>, kind: &str, convert: impl Fn(V) -> W,
) -> Result<BTreeMap<L, W>, String> {
  positions
    .iter()
    .map(|(key, position)| {
      let id = keys
        .get(key)
        .ok_or_else(|| format!("milestone map references unknown {kind} `{key}` in this game"))?;
      Ok((id.clone(), convert(*position)))
    })
    .collect()
}

pub(super) async fn write_bucket_map(
  db: &impl ConnectionTrait, game_id: i64, game_bucket: &GameBucket, map: &MilestoneMap,
) -> Result<(), ResponseError> {
  let next = if map.is_empty() {
    BucketMap::default()
  } else {
    NodeKeys::load(db, game_id)
      .await?
      .encode(map)
      .map_err(ResponseError::BadRequest)?
  };
  if game_bucket.milestone_map().await? != next {
    game_bucket.set_milestone_map(&next).await?;
  }
  Ok(())
}

pub(super) async fn read_bucket_map(
  db: &impl ConnectionTrait, game_id: i64, game_bucket: &GameBucket,
) -> Result<MilestoneMap, SyncError> {
  let map = game_bucket.milestone_map().await.map_err(|err| match err {
    BucketError::TomlDeError(_) => {
      SyncError::PushRejected(format!("invalid milestone-map.toml: {err}"))
    }
    err => err.into(),
  })?;
  if map.challenges.is_empty() && map.milestones.is_empty() {
    return Ok(MilestoneMap::default());
  }
  NodeKeys::load(db, game_id)
    .await?
    .resolve(&map)
    .map_err(SyncError::PushRejected)
}

#[cfg(test)]
mod tests {
  use super::*;

  #[test]
  fn layout_delta_preserves_nodes_omitted_by_a_stale_editor() {
    let a = GridPosition { col: 1, row: 3 };
    let b = GridPosition { col: -3, row: 4 };
    let c = GridPosition { col: 7, row: -5 };
    let mut map = MilestoneMap::default();
    apply_delta(
      &mut map,
      MilestoneMap {
        challenges: [(2, a), (3, c)].into(),
        ..Default::default()
      },
    );
    let delta = MilestoneMap {
      challenges: [(1, a), (2, b)].into(),
      ..Default::default()
    };
    assert_eq!(apply_delta(&mut map, delta.clone()), 2);
    assert_eq!(map.challenges, [(1, a), (2, b), (3, c)].into());
    assert_eq!(apply_delta(&mut map, delta), 0);
  }

  #[test]
  fn layout_uses_portable_keys_and_resolves_ids_in_the_target_game() {
    let p = GridPosition { col: -2, row: 5 };
    // Challenge and milestone IDs can share a numeric value.
    let map = MilestoneMap {
      challenges: [(11, p)].into(),
      milestones: [(11, p)].into(),
    };
    let source = NodeKeys {
      challenges: [(11, "web".into())].into(),
      milestones: [(11, "Warm up".into())].into(),
    };
    let repo = source.encode(&map).unwrap();
    let destination = NodeKeys {
      challenges: [(23, "web".into())].into(),
      milestones: [(41, "Warm up".into())].into(),
    };
    let actual = destination.resolve(&repo).unwrap();
    assert_eq!(actual.challenges, [(23, p)].into());
    assert_eq!(actual.milestones, [(41, p)].into());
    assert!(NodeKeys::default().resolve(&repo).is_err());
    assert!(NodeKeys::default().encode(&map).is_err());
  }

  #[tokio::test]
  #[ignore = "requires RET2SHELL_LAYOUT_TEST_DSN pointing at a disposable migrated PostgreSQL database"]
  async fn layout_save_commits_node_deltas_and_round_trips_through_git() {
    let dsn = std::env::var("RET2SHELL_LAYOUT_TEST_DSN").expect("test database DSN");
    let conn = sea_orm::Database::connect(dsn).await.unwrap();
    conn.execute_unprepared(
      r#"
      INSERT INTO game (id, name, brief, start_at, end_at, register_at, archive_at, hidden,
          offline, frozen, host_type, team_size, enable_audit, can_register_after_started,
          weight, bucket, token, access_policy)
      SELECT id, 'layout fixture', 'test only', now(), now(), now(), now(),
          false, false, false, 1, 2, false, false, 0, 'fixture-' || id, 'fixture',
          '{"institutes":[],"restrict":false,"sync":0}'
      FROM (VALUES (101), (102)) AS games(id);
      INSERT INTO challenge (id, name, content, hidden, game_id, score_rule, score, bucket)
      SELECT id, bucket, '', false, game_id, '{"initial":100,"minimum":100,"decay":1}', 100, bucket
      FROM (VALUES (111,101,'web'), (112,101,'crypto'), (113,101,'misc'),
                   (211,102,'web'), (212,102,'crypto'), (213,102,'misc')) AS challenges(id,game_id,bucket);
      INSERT INTO challenge_milestone (id, game_id, name, description, prerequisites)
      VALUES (114, 101, 'Finish', 'Synthetic', '[111]'),
             (214, 102, 'Finish', 'Synthetic', '[211]');
      "#,
    )
    .await
    .unwrap();

    let root = std::env::temp_dir().join(format!("ret2shell-layout-test-{}", nanoid::nanoid!()));
    let path = root.join("fixture-101");
    let git = r2s_bucket::git::Git::new(&path).await.unwrap();
    let git_cmd = |args: &[&str]| {
      let out = std::process::Command::new("git")
        .current_dir(&path)
        .args(args)
        .output()
        .unwrap();
      assert!(
        out.status.success(),
        "{}",
        String::from_utf8_lossy(&out.stderr)
      );
      String::from_utf8(out.stdout).unwrap().trim().to_owned()
    };
    git_cmd(&["config", "user.name", "layout-test"]);
    git_cmd(&["config", "user.email", "layout-test@example.invalid"]);
    std::fs::write(path.join(".gitignore"), ".lock\n").unwrap();
    git
      .take_shot(
        ":tada: test fixture",
        "layout-test",
        "layout-test@example.invalid",
      )
      .await
      .unwrap();
    let base = git.get_head().await.unwrap();
    let bucket = Bucket::open(root.clone()).await;
    let game = game::get(&conn, 101).await.unwrap().unwrap();
    let patch = |delta| {
      update_layout(
        State(Database { conn: conn.clone() }),
        State(bucket.clone()),
        Extension(Token {
          account: "layout-test".into(),
          ..Default::default()
        }),
        Extension(game.clone()),
        Json(delta),
      )
    };
    let a = GridPosition { col: -2, row: 1 };
    let b = GridPosition { col: 4, row: -3 };
    assert_eq!(
      patch(MilestoneMap {
        challenges: [(112, a), (113, a)].into(),
        milestones: [(114, b)].into(),
      })
      .await
      .unwrap()
      .0
      .updated,
      3
    );
    let delta = MilestoneMap {
      challenges: [(111, b), (112, b)].into(),
      ..Default::default()
    };
    let result = patch(delta.clone()).await.unwrap().0;
    assert_eq!(result.updated, 2);
    assert_eq!(
      result.layout.challenges,
      [(111, b), (112, b), (113, a)].into()
    );
    assert_eq!(patch(delta).await.unwrap().0.updated, 0);
    assert!(
      patch(MilestoneMap {
        challenges: [(211, a)].into(),
        ..Default::default()
      })
      .await
      .is_err()
    );

    let head = git.get_head().await.unwrap();
    assert_eq!(
      git_cmd(&["rev-list", "--count", &format!("{base}..{head}")]),
      "2"
    );
    assert_eq!(
      git_cmd(&["diff", "--name-only", &base, &head]),
      "milestone-map.toml"
    );
    assert_eq!(get_map(&conn, 101).await.unwrap(), result.layout);

    // Import the committed file for a game whose database IDs are different.
    let repo = bucket.at("fixture-101").await.unwrap();
    let txn = conn.begin().await.unwrap();
    let imported = read_bucket_map(&txn, 102, &repo).await.unwrap();
    game::set_milestone_map(&txn, 102, imported.clone())
      .await
      .unwrap();
    txn.commit().await.unwrap();
    assert_eq!(imported.challenges, [(211, b), (212, b), (213, a)].into());
    assert_eq!(imported.milestones, [(214, b)].into());

    let resolved = root.canonicalize().unwrap();
    assert!(resolved.parent() == Some(&std::env::temp_dir().canonicalize().unwrap()));
    std::fs::remove_dir_all(resolved).unwrap();
  }
}
