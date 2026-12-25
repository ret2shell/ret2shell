use sea_orm_migration::prelude::*;

use super::m_20240104_000001_create_game::Game;

pub struct Migration;

impl MigrationName for Migration {
  fn name(&self) -> &str {
    "m_20261130_000001_game_milestone_map"
  }
}

#[async_trait::async_trait]
impl MigrationTrait for Migration {
  async fn up(&self, manager: &SchemaManager) -> Result<(), DbErr> {
    manager
      .alter_table(
        Table::alter()
          .table(Game::Table)
          .add_column_if_not_exists(
            ColumnDef::new(Alias::new("milestone_map"))
              .json_binary()
              .not_null()
              .default("{}"),
          )
          .to_owned(),
      )
      .await
  }

  async fn down(&self, manager: &SchemaManager) -> Result<(), DbErr> {
    manager
      .alter_table(
        Table::alter()
          .table(Game::Table)
          .drop_column(Alias::new("milestone_map"))
          .to_owned(),
      )
      .await
  }
}

#[cfg(test)]
mod tests {
  use sea_orm::{ConnectionTrait, Database, DbBackend, Statement};
  use sea_orm_migration::MigratorTrait;

  use crate::Migrator;

  #[tokio::test]
  #[ignore = "requires RET2SHELL_LAYOUT_TEST_DSN pointing at a disposable empty PostgreSQL database"]
  async fn milestone_map_upgrade_preserves_legacy_games() {
    let dsn = std::env::var("RET2SHELL_LAYOUT_TEST_DSN").expect("test database DSN");
    let db = Database::connect(dsn).await.unwrap();
    assert!(
      Migrator::get_applied_migrations(&db)
        .await
        .unwrap()
        .is_empty()
    );
    Migrator::up(&db, Some((Migrator::migrations().len() - 1) as u32))
      .await
      .unwrap();

    db.execute_unprepared(
      r#"
      INSERT INTO game (id, name, brief, start_at, end_at, register_at, archive_at, hidden,
          offline, frozen, host_type, team_size, enable_audit, can_register_after_started,
          weight, token, access_policy)
      SELECT id, 'legacy ' || id, 'before layout migration', '2025-01-02'::timestamptz,
          '2025-01-03'::timestamptz, '2025-01-01'::timestamptz, '2025-01-04'::timestamptz,
          false, false, false, 1, 2, false, false, 0, 'fixture', '{"institutes":[],"restrict":false,"sync":0}'
      FROM generate_series(1, 3) AS id;
      INSERT INTO challenge (id, name, content, hidden, game_id, score_rule, score, bucket, prerequisites)
      VALUES (1, 'Standalone', '', false, 1, '{"initial":100,"minimum":100,"decay":1}', 100, 'solo', '[]'),
             (2, 'Gate', '', false, 1, '{"initial":100,"minimum":100,"decay":1}', 100, 'gate', '[1]'),
             (3, 'Start', '', false, 2, '{"initial":100,"minimum":100,"decay":1}', 100, 'start', '[]'),
             (4, 'Next', '', false, 2, '{"initial":100,"minimum":100,"decay":1}', 100, 'next', '[3]');
      INSERT INTO challenge_milestone (game_id, name, description, prerequisites, bonus_score)
      VALUES (1, 'Finish', 'Legacy automatic graph', '[2]', 30);
      "#,
    )
    .await
    .unwrap();

    let snapshot = r#"
      SELECT jsonb_build_object(
        'games', (SELECT jsonb_agg(to_jsonb(g) - 'milestone_map' ORDER BY id) FROM game g),
        'challenges', (SELECT jsonb_agg(to_jsonb(c) ORDER BY id) FROM challenge c),
        'milestones', (SELECT jsonb_agg(to_jsonb(m) ORDER BY id) FROM challenge_milestone m)
      )::text AS snapshot
    "#;
    let read_snapshot = || async {
      db.query_one_raw(Statement::from_string(DbBackend::Postgres, snapshot))
        .await
        .unwrap()
        .unwrap()
        .try_get::<String>("", "snapshot")
        .unwrap()
    };
    let before = read_snapshot().await;
    Migrator::up(&db, None).await.unwrap();
    assert_eq!(read_snapshot().await, before);
    let empty_layouts = db
      .query_one_raw(Statement::from_string(
        DbBackend::Postgres,
        "SELECT count(*) AS n FROM game WHERE milestone_map = '{}'::jsonb",
      ))
      .await
      .unwrap()
      .unwrap()
      .try_get::<i64>("", "n")
      .unwrap();
    assert_eq!(empty_layouts, 3);
  }
}
