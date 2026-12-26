use std::{io::Write, net::SocketAddr, process};

use axum::{Router, ServiceExt, extract::Request};
use hyper_util::{client::legacy::connect::HttpConnector, rt::TokioExecutor};
use owo_colors::OwoColorize;
use r2s_config::GlobalConfig;
use r2s_event::{
  Event,
  events::{DevopsEvent, DevopsEventType, EventContainer},
};
use rustls::crypto;
use tokio::signal;
use tower::ServiceExt as _;
use tower_http::normalize_path::NormalizePath;
use tracing::{error, info, warn};

use crate::{middleware::pre_normalize_uri::PreNormalizeUri, traits::GlobalState};

mod logger;
mod middleware;
mod routes;
mod traits;
mod utility;
mod worker;

include!(concat!(env!("OUT_DIR"), "/constants.rs"));

/// Show greet information.
pub fn greet() {
  println!(
    "[START UP] {} {}",
    "Ret 2 Shell".bold(),
    R2S_FULL_VERSION.dimmed()
  );
  println!(
    "----------------------------- {} -----------------------------",
    "server log starts here".to_uppercase().bold()
  );
}

pub use routes::run_post_receive;

pub async fn up(config: GlobalConfig) -> anyhow::Result<()> {
  let guards = logger::initialize(&config.logging).await?;
  info!(">> server initialization started <<");
  info!("Ret2Shell is distributed under the Ret2Shell Public License 2.0.");
  info!(
    "It is a GPL-3.0-derived copyleft license with limited user-facing monetization restrictions."
  );
  info!("See LICENSE and COMMERCIAL_POLICY.md for details.");

  match crypto::aws_lc_rs::default_provider().install_default() {
    Ok(_) => info!("using `AWS Libcrypto` as default crypto backend."),
    Err(err) => {
      error!("`AWS Libcrypto` is not available: {:?}", err);
      warn!(
        "try to use `ring` as default crypto backend, this backend does not support post-quantum algorithms."
      );
      #[allow(deprecated)]
      crypto::ring::default_provider()
        .install_default()
        .inspect_err(|err| {
          error!("`ring` is not available: {:?}", err);
          error!("All crypto backend are not available, exiting...");
          process::exit(1);
        })
        .ok();
      info!("using `ring` as default crypto backend.");
    }
  }
  info!("loading module: < Auditor >");
  let auditor = r2s_auditor::initialize(&config.auditor).await?;
  info!("loading module: < Engine >");
  let engine = r2s_engine::initialize();
  info!("loading module: < Database >");
  let (db, migrated) = r2s_migrator::initialize(&config.database).await?;
  info!("loading module: < Cache >");
  let cache = r2s_cache::initialize(&config.cache, Some(migrated)).await?;
  info!("loading module: < Bucket >");
  let bucket = r2s_bucket::initialize(&config.bucket).await?;
  info!("loading module: < Message Queue >");
  let queue = r2s_queue::initialize(&config.queue).await?;
  info!("loading module: < Event Manager >");
  let event = r2s_event::initialize();
  info!("loading module: < OAuth >");
  let oauth = r2s_oauth::initialize(&config.auth).await;
  info!("loading module: < Cluster >");
  let cluster = r2s_cluster::initialize(&config.cluster).await?;
  info!("loading module: < Media Storage >");
  let media = r2s_media::initialize(&config.media).await?;
  info!("loading module: < Checker >");
  let checker = r2s_checker::initialize().await;
  info!("starting workers: < Email Worker >");
  worker::email::spawn(queue.subscribe("email").await?, db.clone());
  info!("starting workers: < Event Worker >");
  worker::event::spawn(queue.subscribe("event").await?, event.clone(), db.clone());
  info!("starting workers: < IP Record Worker >");
  worker::ip_record::spawn(queue.subscribe("ip-record").await?, db.clone());

  info!("setup panic event handler...");
  push_panic_event(queue.clone()).await;

  let state = GlobalState {
    config: config.clone(),
    requestor: hyper_util::client::legacy::Client::<(), ()>::builder(TokioExecutor::new())
      .build(HttpConnector::new()),
    db,
    cache,
    auditor,
    bucket,
    engine,
    event,
    queue,
    oauth,
    cluster,
    checker,
    media,
    version: R2S_VERSION.to_string(),
  };
  info!("modules loaded, constructing router...");

  let router = routes::initialize(config.server.clone(), state.clone()).await?;
  let router = normalize_paths(router, &config.server.as_ref().unwrap().api_base_path);
  info!("router constructed.");

  info!(">> server initialization finished <<");

  info!("starting server...");

  let server_config = config
    .server
    .ok_or(anyhow::anyhow!("server configuration not found"))?;

  let addr_str = format!("{}:{}", server_config.host, server_config.port);

  let addr = tokio::net::TcpListener::bind(addr_str.clone())
    .await
    .expect("failed to bind server address");
  info!("高性能ですから! (∠・ω< )⌒☆");
  info!("server started at [ {} ]", addr_str);
  axum::serve(
    addr,
    ServiceExt::<Request>::into_make_service_with_connect_info::<SocketAddr>(router),
  )
  .with_graceful_shutdown(shutdown_signal(state))
  .await
  .expect("failed to start server.");

  drop(guards);
  Ok(())
}

pub async fn down(config: GlobalConfig) -> anyhow::Result<()> {
  println!(
    "{}",
    "WARNING: this operation will drop all your data!"
      .bold()
      .bright_red()
  );
  println!(
    "{}",
    "Please only run it on development server."
      .bold()
      .bright_red()
  );
  print!(
    "Are you sure to continue? [{}/{}]: ",
    "I am sure to do that".red(),
    "NO".bold().green()
  );
  std::io::stdout().flush()?;
  let mut input = String::new();
  std::io::stdin().read_line(&mut input)?;
  if !input.trim().to_lowercase().eq("i am sure to do that") {
    warn!("cleanup aborted");
    return Ok(());
  }
  let guards = logger::initialize(&config.logging).await?;
  warn!(">> server cleanup started <<");
  r2s_migrator::down(&config.database).await?;
  info!("cleanup done: < Database >");
  r2s_cache::down(&config.cache).await?;
  info!("cleanup done: < Cache >");
  r2s_bucket::down(&config.bucket).await?;
  info!("cleanup done: < Bucket >");

  warn!(">> server cleanup finished <<");

  drop(guards);
  Ok(())
}

async fn push_panic_event(queue: r2s_queue::Queue) {
  std::panic::set_hook(Box::new(move |panic| {
    if let Some(location) = panic.location() {
      error!(
          message = %panic,
          panic.file = location.file(),
          panic.line = location.line(),
          panic.column = location.column(),
      );
      let event = EventContainer {
        game_id: 0,
        event: Event::Devops(Box::new(DevopsEvent {
          event_type: DevopsEventType::ServerPanic,
          running: None,
          pending: None,
          message: Some(format!(
            "Panic at: file={}, line={}:{}, message={}",
            location.file(),
            location.line(),
            location.column(),
            panic
          )),
        })),
      };
      let queue = queue.clone();
      tokio::spawn(async move {
        queue.publish("event", event, "GLOBAL").await.ok();
      });
    } else {
      error!(message = %panic);
      let event = EventContainer {
        game_id: 0,
        event: Event::Devops(Box::new(DevopsEvent {
          event_type: DevopsEventType::ServerPanic,
          running: None,
          pending: None,
          message: Some(format!("Panic at: {panic}")),
        })),
      };
      let queue = queue.clone();
      tokio::spawn(async move {
        queue.publish("event", event, "GLOBAL").await.ok();
      });
    }
  }));
}

async fn shutdown_signal(_state: GlobalState) {
  let ctrl_c = async {
    signal::ctrl_c()
      .await
      .expect("failed to install Ctrl+C handler");
  };

  #[cfg(unix)]
  let terminate = async {
    signal::unix::signal(signal::unix::SignalKind::terminate())
      .expect("failed to install signal handler")
      .recv()
      .await;
  };

  #[cfg(not(unix))]
  let terminate = std::future::pending::<()>();

  tokio::select! {
      _ = ctrl_c => {
          info!("termination `Ctrl+C` received, shutting down...");
          std::process::exit(0);
      },
      _ = terminate => {
          info!("termination signal received, shutting down...");
          std::process::exit(0);
      },
  }
}

fn normalize_paths(router: Router, api_base_path: &str) -> Router {
  // `api_base_path` is validated at config load to be a non-root absolute path
  // (e.g. `/api`), so frontend/static paths are excluded from normalization.
  let api_path = api_base_path.trim_end_matches('/').to_owned();
  // Native API routes normalize trailing slashes before matching. Protocol
  // proxies preserve their original path/query via the `PreNormalizeUri`
  // extension instead of maintaining a path exemption list.
  // https://github.com/ret2shell/ret2shell/issues/583
  Router::new().fallback_service(tower::service_fn(move |mut req: Request| {
    let router = router.clone();
    let path = req.uri().path();
    let is_api = path
      .strip_prefix(&api_path)
      .is_some_and(|suffix| suffix.is_empty() || suffix.starts_with('/'));
    if is_api {
      let pre_normalize_uri = PreNormalizeUri(req.uri().clone());
      req.extensions_mut().insert(pre_normalize_uri);
    }
    async move {
      if is_api {
        NormalizePath::trim_trailing_slash(router)
          .oneshot(req)
          .await
      } else {
        router.oneshot(req).await
      }
    }
  }))
}

#[cfg(test)]
mod tests {
  use axum::{
    body::{Body, to_bytes},
    http::Method,
    routing::any,
  };

  use super::*;
  use crate::middleware::pre_normalize_uri;

  #[tokio::test]
  async fn preserves_registry_paths_and_queries() {
    for base in ["/api", "/custom/api"] {
      let router = normalize_paths(
        Router::new().nest(
          &format!("{base}/cluster/registry"),
          Router::new().route(
            "/{*path}",
            any(|req: Request| async move {
              format!(
                "{} {}",
                req.method(),
                pre_normalize_uri::path_and_query(&req)
              )
            }),
          ),
        ),
        base,
      );
      for (method, path) in [
        (Method::POST, "/v2/bucket/test/blobs/uploads/"),
        (
          Method::POST,
          "/v2/bucket/test/blobs/uploads/?mount=sha256%3Aabc&from=other",
        ),
        (
          Method::PATCH,
          "/v2/bucket/test/blobs/uploads/uuid?_state=abc%2Fdef",
        ),
        (
          Method::PUT,
          "/v2/bucket/test/blobs/uploads/uuid?digest=sha256%3Aabc",
        ),
        (Method::PUT, "/v2/bucket/test/manifests/latest"),
      ] {
        let response = router
          .clone()
          .oneshot(
            Request::builder()
              .method(method.clone())
              .uri(format!("{base}/cluster/registry{path}"))
              .body(Body::empty())
              .unwrap(),
          )
          .await
          .unwrap();
        let body = to_bytes(response.into_body(), 4096).await.unwrap();
        assert_eq!(body.as_ref(), format!("{method} {path}").as_bytes());
      }
    }
  }

  #[tokio::test]
  async fn normalizes_other_paths() {
    let router = normalize_paths(
      Router::new().route(
        "/{*path}",
        any(|req: Request| async move { req.uri().to_string() }),
      ),
      "/api",
    );
    for path in ["/api/ping", "/api/cluster/registry-other"] {
      let response = router
        .clone()
        .oneshot(
          Request::builder()
            .uri(format!("{path}/?key=a%2Fb"))
            .body(Body::empty())
            .unwrap(),
        )
        .await
        .unwrap();
      let body = to_bytes(response.into_body(), 4096).await.unwrap();
      assert_eq!(body.as_ref(), format!("{path}?key=a%2Fb").as_bytes());
    }
  }
  #[tokio::test]
  async fn preserves_frontend_proxy_paths() {
    for base in ["/api", "/custom/api"] {
      let router = normalize_paths(
        Router::new().route(
          "/{*path}",
          any(|req: Request| async move { format!("{} {}", req.method(), req.uri()) }),
        ),
        base,
      );
      for path in ["/web/", "/api-other/", "/custom/api-other/"] {
        let uri = format!("{path}?key=a%2Fb");
        let response = router
          .clone()
          .oneshot(
            Request::builder()
              .method(Method::POST)
              .uri(&uri)
              .body(Body::empty())
              .unwrap(),
          )
          .await
          .unwrap();
        let body = to_bytes(response.into_body(), 4096).await.unwrap();
        assert_eq!(body.as_ref(), format!("POST {uri}").as_bytes());
      }
    }
  }

  #[tokio::test]
  async fn static_directory_redirect_terminates() {
    use axum::http::{StatusCode, header::LOCATION};
    use tower_http::services::{ServeDir, ServeFile};
    let root = std::env::temp_dir().join(format!("ret2shell-static-{}", nanoid::nanoid!()));
    std::fs::create_dir_all(root.join("assets")).unwrap();
    std::fs::write(root.join("index.html"), "spa").unwrap();
    std::fs::write(root.join("assets/index.html"), "directory").unwrap();
    let router = normalize_paths(
      Router::new().fallback_service(
        ServeDir::new(&root)
          .precompressed_gzip()
          .fallback(ServeFile::new(root.join("index.html"))),
      ),
      "/api",
    );
    let response = router
      .clone()
      .oneshot(
        Request::builder()
          .uri("/assets?key=a%2Fb")
          .body(Body::empty())
          .unwrap(),
      )
      .await
      .unwrap();
    assert_eq!(response.status(), StatusCode::TEMPORARY_REDIRECT);
    let location = response.headers()[LOCATION].to_str().unwrap();
    assert_eq!(location, "/assets/?key=a%2Fb");
    let response = router
      .oneshot(
        Request::builder()
          .uri(location)
          .body(Body::empty())
          .unwrap(),
      )
      .await
      .unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    let body = to_bytes(response.into_body(), 4096).await.unwrap();
    assert_eq!(body.as_ref(), b"directory");
    std::fs::remove_dir_all(root).unwrap();
  }
}
