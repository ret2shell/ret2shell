use std::{
  collections::HashMap,
  path::{Path, PathBuf},
  sync::atomic::{AtomicU64, Ordering},
};

use chrono::Utc;
use deunicode::deunicode_with_tofu;
use r2s_config::cluster::RegistryConfig;
use regex::Regex;
use serde::{Deserialize, Serialize};
use tokio::{
  io::{AsyncRead, AsyncWriteExt},
  process::Command,
};
use tracing::{debug, info, warn};

use crate::ClusterError;

static UPLOAD_SEQUENCE: AtomicU64 = AtomicU64::new(0);

struct TempFileGuard {
  path: PathBuf,
}

impl Drop for TempFileGuard {
  fn drop(&mut self) {
    if let Err(error) = std::fs::remove_file(&self.path)
      && error.kind() != std::io::ErrorKind::NotFound
    {
      warn!(path=?self.path, ?error, "failed to remove temporary image file");
    }
  }
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Registry {
  credentials: Option<RegistryConfig>,
}

#[derive(Deserialize)]
struct Repository {
  repositories: Vec<String>,
}

#[derive(Deserialize)]
struct Tags {
  tags: Vec<String>,
}

impl Registry {
  pub fn new(c: RegistryConfig) -> Self {
    Self {
      credentials: Some(c),
    }
  }

  fn base(&self) -> Result<String, ClusterError> {
    let credentials = self
      .credentials
      .as_ref()
      .ok_or(ClusterError::ConfigNeeded)?;
    if let Some(ref username) = credentials.username {
      if let Some(ref password) = credentials.password {
        Ok(format!(
          "{}:{}@{}",
          username,
          password,
          credentials.server.clone()
        ))
      } else {
        Err(ClusterError::MissingField("password".to_string()))
      }
    } else {
      Ok(credentials.server.clone())
    }
  }

  fn api_base(&self) -> Result<String, ClusterError> {
    let credentials = self
      .credentials
      .as_ref()
      .ok_or(ClusterError::ConfigNeeded)?;
    Ok(format!(
      "{}://{}/v2",
      if credentials.insecure {
        "http"
      } else {
        "https"
      },
      credentials.server.clone()
    ))
  }

  fn authenticate(&self, request: reqwest::RequestBuilder) -> reqwest::RequestBuilder {
    match self
      .credentials
      .as_ref()
      .and_then(RegistryConfig::basic_auth)
    {
      Some((username, password)) => request.basic_auth(username, Some(password)),
      None => request,
    }
  }

  async fn get(&self, url: &str) -> Result<reqwest::Response, ClusterError> {
    Ok(
      self
        .authenticate(reqwest::Client::new().get(url))
        .send()
        .await?,
    )
  }

  pub async fn sync_repo(&mut self) -> Result<HashMap<String, Vec<String>>, ClusterError> {
    let api_base = self.api_base()?;
    let mut result: Vec<String> = Vec::new();
    let mut last = String::new();
    let mut orgs: HashMap<String, Vec<String>> = HashMap::new();
    loop {
      let res = match last {
        ref s if s.is_empty() => self.get(&format!("{api_base}/_catalog?n=1000")).await?,
        ref s => {
          self
            .get(&format!("{api_base}/_catalog?n=1000&last={s}"))
            .await?
        }
      };
      let body: Repository = res.json().await?;
      let repositories = body.repositories;
      if repositories.is_empty() {
        break;
      }
      last = repositories.last().unwrap().clone();
      result.extend(repositories);
    }
    for i in result {
      if i.contains('/') {
        let org = i.split('/').next().unwrap();
        let repo = i.split('/').next_back().unwrap();
        orgs
          .entry(org.to_string())
          .or_default()
          .push(repo.to_string());
      } else {
        orgs.entry("_".to_string()).or_default().push(i);
      }
    }
    Ok(orgs)
  }

  pub async fn images(&self, repository: &str) -> Result<Vec<String>, ClusterError> {
    let api_base = self.api_base()?;
    let res = self
      .get(&format!("{api_base}/{repository}/tags/list"))
      .await?;
    let body: Tags = res.json().await?;
    Ok(body.tags)
  }

  pub async fn upload_image(
    &self, org: &str, name: &str, mut stdin: impl AsyncRead + Send + Unpin,
  ) -> Result<(), ClusterError> {
    if !(name.ends_with(".tar")
      || name.ends_with(".tar.gz")
      || name.ends_with(".tgz")
      || name.ends_with(".tar.zst"))
    {
      return Err(ClusterError::InvalidImageFileType(
        "only support tar/tar.gz/tgz/tar.zst files".to_string(),
      ));
    }
    let tmp_dir = std::env::temp_dir().join("ret2shell");
    if !tmp_dir.exists() {
      tokio::fs::create_dir_all(&tmp_dir).await?;
    }
    if Path::new(name).file_name().and_then(|name| name.to_str()) != Some(name) {
      return Err(ClusterError::PathTraversalDetected(name.to_owned()));
    }
    let upload_name = format!(
      "{}-{}-{}-{name}",
      Utc::now().timestamp_nanos_opt().unwrap_or_default(),
      std::process::id(),
      UPLOAD_SEQUENCE.fetch_add(1, Ordering::Relaxed),
    );
    let file_path = tmp_dir.join(&upload_name);
    let canonical_tmp_dir = tmp_dir.canonicalize()?;
    let file_parent_dir = file_path
      .parent()
      .ok_or(ClusterError::PathTraversalDetected(
        file_path.to_string_lossy().to_string(),
      ))?;
    if !file_parent_dir
      .canonicalize()?
      .starts_with(&canonical_tmp_dir)
    {
      return Err(ClusterError::PathTraversalDetected(
        file_path.to_string_lossy().to_string(),
      ));
    }
    let _temp_file = TempFileGuard {
      path: file_path.clone(),
    };
    async {
      let mut file = tokio::fs::File::create(&file_path).await?;
      debug!(path=?file_path, "uploading file to path");
      tokio::io::copy(&mut stdin, &mut file).await?;
      file.flush().await?;
      drop(file);
      // get tag name without file extension
      let repo = to_image_name(name.split('.').next().unwrap());
      let version = Utc::now().timestamp();
      let mut args = vec![
        "copy".to_string(),
        format!("docker-archive:{upload_name}"),
        format!("docker://{}/{org}/{repo}:{version}", self.base()?),
      ];
      if self.credentials.clone().is_some_and(|c| c.insecure) {
        args.push("--dest-tls-verify=false".to_string());
      }
      let output = Command::new("skopeo")
        .kill_on_drop(true)
        .current_dir(&tmp_dir)
        .args(&args)
        .output()
        .await?;
      if output.status.success() {
        info!(?name, ?org, ?repo, ?version, "uploaded image");
        Ok(())
      } else {
        let error = String::from_utf8_lossy(&output.stderr).to_string();
        warn!(?error, "upload image failed");
        Err(ClusterError::UploadFailed(error))
      }
    }
    .await
  }
}

fn to_image_name(file: &str) -> String {
  let file = deunicode_with_tofu(file, "_").trim().to_owned();
  let escape_filesystem = Regex::new(r#"[\\\/:\*\?\"<>\|\ ]"#).unwrap();
  let escape_printable = Regex::new(r#"[^[:print:]]"#).unwrap();
  let file = escape_filesystem.replace_all(&file, "_").to_string();
  escape_printable
    .replace_all(&file, "")
    .to_string()
    .to_lowercase()
}

#[cfg(test)]
mod tests {
  use super::*;

  fn config(username: Option<&str>, password: Option<&str>) -> RegistryConfig {
    RegistryConfig {
      username: username.map(str::to_owned),
      password: password.map(str::to_owned),
      server: "registry.example.com".to_owned(),
      insecure: true,
      external: "registry.example.com".to_owned(),
      enabled: Some(true),
    }
  }

  fn authorization(config: RegistryConfig) -> Option<String> {
    let request = Registry::new(config)
      .authenticate(reqwest::Client::new().get("http://registry.example.com/v2/_catalog"))
      .build()
      .unwrap();
    request
      .headers()
      .get(reqwest::header::AUTHORIZATION)
      .and_then(|value| value.to_str().ok())
      .map(str::to_owned)
  }

  #[test]
  fn catalog_requests_include_basic_auth() {
    assert_eq!(
      authorization(config(Some("ci"), Some("secret"))).as_deref(),
      Some("Basic Y2k6c2VjcmV0")
    );
  }

  #[test]
  fn catalog_requests_stay_anonymous_without_credentials() {
    assert_eq!(authorization(config(None, None)), None);
  }
}
