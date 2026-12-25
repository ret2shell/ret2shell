use std::{
  collections::BTreeMap,
  fs::OpenOptions,
  io::ErrorKind,
  path::{Path, PathBuf},
};

use chrono::{DateTime, Utc, serde::ts_seconds};
use deunicode::deunicode_with_tofu;
use heck::ToSnakeCase;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use serde_repr::{Deserialize_repr, Serialize_repr};
use tokio::fs::{read_to_string, remove_dir_all, remove_file, write};
use tracing::error;

use crate::{
  challenge,
  git::{CommitLog, Git},
  traits::{BucketError, init_dir},
};

#[derive(Debug)]
pub struct GameBucket {
  pub name: String,
  path: PathBuf,
  pub git: Git,
  lock: Option<RepoLock>,
  cleanup_on_drop: bool,
}

#[derive(Debug)]
pub struct RepoLock {
  path: PathBuf,
}

impl RepoLock {
  pub fn acquire(repo_path: impl AsRef<Path>) -> Result<Self, BucketError> {
    let path = repo_path.as_ref().join(".lock");
    match OpenOptions::new().write(true).create_new(true).open(&path) {
      Ok(_) => Ok(Self { path }),
      Err(err) if err.kind() == ErrorKind::AlreadyExists => Err(BucketError::LockError),
      Err(err) => Err(BucketError::IoError(err)),
    }
  }
}

impl Drop for RepoLock {
  fn drop(&mut self) {
    std::fs::remove_file(&self.path).ok();
  }
}

#[derive(Clone, Debug, Serialize_repr, Deserialize_repr)]
#[repr(i32)]
pub enum HostType {
  CTFTraining = 0,
  CTFGame     = 1,
}

#[derive(Clone, Copy, Debug)]
pub enum GameDocument {
  Readme,
  Training,
  Rules,
}

impl GameDocument {
  pub const fn file_name(self) -> &'static str {
    match self {
      Self::Readme => "README.md",
      Self::Training => "TRAINING.md",
      Self::Rules => "RULES.md",
    }
  }
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct AccessPolicy {
  pub sync: i32,
}

/// A game milestone persisted in `milestones.toml` at the game bucket root.
/// Prerequisites refer to challenges by their bucket names.
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Milestone {
  pub name: String,
  pub description: String,
  pub avatar: Option<String>,
  pub bonus_score: i32,
  #[serde(default)]
  pub prerequisites: Vec<String>,
  /// How many of the prerequisites must be solved before the milestone is
  /// achieved. `0` means all of them.
  #[serde(default)]
  pub unlock_limit: i32,
}

#[derive(Clone, Debug, Default, Serialize, Deserialize)]
pub struct Milestones {
  #[serde(default)]
  pub milestones: Vec<Milestone>,
}

pub const MILESTONE_MAP_FILE: &str = "milestone-map.toml";

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct GridPosition {
  pub col: i32,
  pub row: i32,
}

/// Sparse positions keyed by challenge bucket and milestone name, not database
/// IDs.
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(default, deny_unknown_fields)]
pub struct MilestoneMap {
  #[serde(skip_serializing_if = "BTreeMap::is_empty")]
  pub challenges: BTreeMap<String, GridPosition>,
  #[serde(skip_serializing_if = "BTreeMap::is_empty")]
  pub milestones: BTreeMap<String, GridPosition>,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct GameConfig {
  pub name: String,
  #[serde(with = "ts_seconds")]
  pub updated_at: DateTime<Utc>,
  pub brief: String,
  #[serde(with = "ts_seconds")]
  pub start_at: DateTime<Utc>,
  #[serde(with = "ts_seconds")]
  pub end_at: DateTime<Utc>,
  #[serde(with = "ts_seconds")]
  pub register_at: DateTime<Utc>,
  #[serde(with = "ts_seconds")]
  pub archive_at: DateTime<Utc>,
  pub host_type: HostType,
  pub team_size: i32,
  pub env_limit: Option<i32>,
  pub access_policy: AccessPolicy,
  pub cover: Option<String>,
  pub logo: Option<String>,
  pub can_register_after_started: bool,
  pub award_rate: i32,
  pub weight: i32,
}

impl GameBucket {
  pub async fn open(
    root_path: impl AsRef<Path>, name: impl AsRef<str>, should_lock: bool,
  ) -> Result<Self, BucketError> {
    let game_path = root_path.as_ref().join(name.as_ref());
    let git = Git::try_open(&game_path).await?;
    let lock = should_lock
      .then(|| RepoLock::acquire(&game_path))
      .transpose()?;
    Ok(Self {
      name: name.as_ref().to_owned(),
      path: game_path,
      git,
      lock,
      cleanup_on_drop: should_lock,
    })
  }

  pub async fn new(
    root_path: impl AsRef<Path>, game_bucket_name: impl AsRef<str>, game: GameConfig,
  ) -> Result<Self, BucketError> {
    let game_path = root_path.as_ref().join(game_bucket_name.as_ref());
    let git = Git::new(&game_path).await?;
    init_dir!(game_path, "challenges");
    init_dir!(game_path, "writeups");
    write(
      game_path.join("config.toml"),
      toml::to_string_pretty(&game)?,
    )
    .await?;
    write(game_path.join(".gitignore"), ".lock").await?;
    git
      .take_shot(
        ":tada: game created",
        "platform",
        "platform@private.ret.sh.cn",
      )
      .await?;

    Ok(Self {
      name: game_bucket_name.as_ref().to_owned(),
      path: game_path,
      git,
      lock: None,
      cleanup_on_drop: false,
    })
  }

  pub async fn at(
    &self, challenge: impl AsRef<str>,
  ) -> Result<challenge::ChallengeBucket, BucketError> {
    challenge::ChallengeBucket::open(
      &self.path.join("challenges"),
      challenge,
      self.lock.is_some(),
    )
    .await
  }

  pub async fn commit(
    &self, message: impl AsRef<str>, author: impl AsRef<str>, email: impl AsRef<str>,
  ) -> Result<(), BucketError> {
    if self.lock.is_none() {
      return Err(BucketError::NeedLocking);
    }
    self.git.take_shot(message, author, email).await?;
    Ok(())
  }

  pub async fn cleanup(&self) -> Result<(), BucketError> {
    if self.lock.is_none() {
      return Err(BucketError::NeedLocking);
    }
    self.git.cleanup().await?;
    Ok(())
  }

  pub async fn logs(&self, challenge: impl AsRef<str>) -> Result<Vec<CommitLog>, BucketError> {
    let sub_path = "challenges".to_owned() + "/" + challenge.as_ref();
    // check path traversal
    let full_path = self.path.join(&sub_path);
    if !full_path.exists() {
      return Err(BucketError::PathDoesNotExist(sub_path));
    }
    if !full_path
      .canonicalize()?
      .starts_with(self.path.canonicalize()?)
    {
      return Err(BucketError::PathTraversal);
    }
    self.git.logs(sub_path).await
  }

  pub async fn set_config(&self, game: Value) -> Result<(), BucketError> {
    if self.lock.is_none() {
      return Err(BucketError::NeedLocking);
    }
    let game: GameConfig = serde_json::from_value(game)?;
    write(
      self.path.join("config.toml"),
      toml::to_string_pretty(&game)?,
    )
    .await?;
    Ok(())
  }

  pub async fn read_document(&self, document: GameDocument) -> Result<Option<String>, BucketError> {
    match read_to_string(self.path.join(document.file_name())).await {
      Ok(content) => Ok(Some(content)),
      Err(err) if err.kind() == ErrorKind::NotFound => Ok(None),
      Err(err) => Err(err.into()),
    }
  }

  pub async fn write_document(
    &self, document: GameDocument, content: &str,
  ) -> Result<(), BucketError> {
    if self.lock.is_none() {
      return Err(BucketError::NeedLocking);
    }
    write(self.path.join(document.file_name()), content).await?;
    Ok(())
  }

  pub async fn config(&self) -> Result<GameConfig, BucketError> {
    let config_str = read_to_string(self.path.join("config.toml")).await?;
    let config: GameConfig = toml::from_str(&config_str)?;
    Ok(config)
  }

  pub async fn set_milestones(&self, milestones: Milestones) -> Result<(), BucketError> {
    if self.lock.is_none() {
      return Err(BucketError::NeedLocking);
    }
    write(
      self.path.join("milestones.toml"),
      toml::to_string_pretty(&milestones)?,
    )
    .await?;
    Ok(())
  }

  pub async fn milestones(&self) -> Result<Milestones, BucketError> {
    let path = self.path.join("milestones.toml");
    if !path.exists() {
      return Ok(Milestones::default());
    }
    let config = toml::from_str(&read_to_string(&path).await?)?;
    Ok(config)
  }

  pub async fn milestone_map(&self) -> Result<MilestoneMap, BucketError> {
    match read_to_string(self.path.join(MILESTONE_MAP_FILE)).await {
      Ok(content) => Ok(toml::from_str(&content)?),
      Err(err) if err.kind() == ErrorKind::NotFound => Ok(MilestoneMap::default()),
      Err(err) => Err(err.into()),
    }
  }

  pub async fn set_milestone_map(&self, map: &MilestoneMap) -> Result<(), BucketError> {
    if self.lock.is_none() {
      return Err(BucketError::NeedLocking);
    }
    let path = self.path.join(MILESTONE_MAP_FILE);
    if map.challenges.is_empty() && map.milestones.is_empty() {
      match remove_file(path).await {
        Ok(()) => {}
        Err(err) if err.kind() == ErrorKind::NotFound => {}
        Err(err) => return Err(err.into()),
      }
    } else {
      write(path, toml::to_string_pretty(map)?).await?;
    }
    Ok(())
  }

  pub async fn create(&self, challenge: Value) -> Result<challenge::ChallengeBucket, BucketError> {
    if self.lock.is_none() {
      return Err(BucketError::NeedLocking);
    }
    let challenge_config: challenge::ChallengeConfig = serde_json::from_value(challenge)?;
    let challenge_name = deunicode_with_tofu(challenge_config.name.as_ref(), "_")
      .trim()
      .to_owned()
      .to_snake_case();
    let challenge_name = if challenge_name.len() > 72 {
      challenge_name[..72].to_owned()
    } else {
      challenge_name
    };
    let challenge_name = format!("{}_{:x}", challenge_name, Utc::now().timestamp(),);
    if self.path.join("challenges").join(&challenge_name).exists() {
      return Err(BucketError::PathConflict(challenge_name));
    }
    match challenge::ChallengeBucket::new(
      &self.path.join("challenges"),
      &challenge_name,
      challenge_config,
    )
    .await
    {
      Ok(bucket) => Ok(bucket),
      Err(BucketError::PathConflict(_)) => {
        error!(challenge=?challenge_name, "challenge bucket path conflict");
        Err(BucketError::PathConflict(challenge_name))
      }
      Err(e) => {
        error!(error=?e, "failed to create challenge bucket");
        // cleanup the failed created challenge bucket
        // it may not exist so we ignore the error
        remove_dir_all(self.path.join("challenges").join(&challenge_name))
          .await
          .ok();
        Err(e)
      }
    }
  }

  pub async fn delete(&self, challenge: impl AsRef<str>) -> Result<(), BucketError> {
    if self.lock.is_none() {
      return Err(BucketError::NeedLocking);
    }
    let _ = self.at(&challenge).await?;
    remove_dir_all(self.path.join("challenges").join(challenge.as_ref())).await?;
    Ok(())
  }
}

impl Drop for GameBucket {
  fn drop(&mut self) {
    if self.cleanup_on_drop && self.lock.is_some() {
      self.git.cleanup_sync().ok();
    }
  }
}

#[cfg(test)]
mod tests {
  use super::{GridPosition, Milestone, MilestoneMap, Milestones};

  #[test]
  fn milestone_map_round_trips_sparse_positions_with_quoted_names() {
    let map = MilestoneMap {
      challenges: [("web_01".into(), GridPosition { col: -2, row: 7 })].into(),
      milestones: [(
        "Phase 1. \"Intro\"".into(),
        GridPosition { col: 3, row: -5 },
      )]
      .into(),
    };

    let file = toml::to_string_pretty(&map).unwrap();
    assert_eq!(toml::from_str::<MilestoneMap>(&file).unwrap(), map);
    assert_eq!(
      toml::from_str::<MilestoneMap>("").unwrap(),
      MilestoneMap::default()
    );
    assert!(toml::from_str::<MilestoneMap>("milsetones = {}").is_err());
  }

  #[test]
  fn milestones_round_trips_through_toml() {
    let milestones = Milestones {
      milestones: vec![Milestone {
        name: "half-way".to_owned(),
        description: "solve the first half".to_owned(),
        avatar: Some("avatar-hash".to_owned()),
        bonus_score: 200,
        unlock_limit: 0,
        prerequisites: vec!["web_1700000000".to_owned(), "pwn_1700000001".to_owned()],
      }],
    };
    let serialized = toml::to_string_pretty(&milestones).unwrap();
    let parsed: Milestones = toml::from_str(&serialized).unwrap();
    assert_eq!(parsed.milestones.len(), 1);
    let milestone = &parsed.milestones[0];
    assert_eq!(milestone.name, "half-way");
    assert_eq!(milestone.bonus_score, 200);
    assert_eq!(milestone.avatar.as_deref(), Some("avatar-hash"));
    assert_eq!(milestone.prerequisites.len(), 2);
  }

  #[test]
  fn milestones_tolerates_legacy_files_without_prerequisites() {
    let parsed: Milestones = toml::from_str(
      r#"
[[milestones]]
name = "legacy"
description = "legacy milestone"
avatar = "hash"
bonus_score = 100
"#,
    )
    .unwrap();
    assert_eq!(parsed.milestones.len(), 1);
    assert!(parsed.milestones[0].prerequisites.is_empty());
  }
}
