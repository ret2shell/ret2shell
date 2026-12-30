use axum::http::{Request, Uri};

/// Stores the request URI captured before trailing-slash normalization.
///
/// Axum's nested routers strip route prefixes from [`Uri`], so this stores the
/// full original URI and lets handlers reconstruct the path and query relative
/// to their current nested router.
#[derive(Clone, Debug)]
pub struct PreNormalizeUri(pub Uri);

impl PreNormalizeUri {
  /// Returns the original path and query relative to the current nested router.
  ///
  /// `current_uri` must be the normalized URI visible in the handler. Path
  /// normalization only trims leading/trailing slashes and keeps the query, so
  /// restoring the original trailing slashes and query is sufficient. Leading
  /// duplicate slashes collapsed by normalization are intentionally not
  /// restored.
  pub fn path_and_query_relative(&self, current_uri: &Uri) -> String {
    let original_path = self.0.path();
    let mut path = current_uri.path().to_owned();
    if path != "/" {
      let trailing_slashes = original_path.len() - original_path.trim_end_matches('/').len();
      if trailing_slashes > 0 && !path.ends_with('/') {
        path.push_str(&"/".repeat(trailing_slashes));
      }
    }
    if let Some(query) = self.0.query() {
      path.push('?');
      path.push_str(query);
    }
    path
  }
}

/// Returns the path and query relative to the current nested router, preferring
/// the original URI captured before path normalization.
pub fn path_and_query<B>(req: &Request<B>) -> String {
  req
    .extensions()
    .get::<PreNormalizeUri>()
    .map(|original| original.path_and_query_relative(req.uri()))
    .unwrap_or_else(|| {
      req
        .uri()
        .path_and_query()
        .map(|pq| pq.as_str().to_owned())
        .unwrap_or_else(|| req.uri().path().to_owned())
    })
}

#[cfg(test)]
mod tests {
  use axum::http::{Method, Request, Uri};

  use super::*;

  #[test]
  fn restores_trailing_slash_and_query() {
    let original = PreNormalizeUri(Uri::from_static(
      "/api/cluster/registry/v2/bucket/test/blobs/uploads/?mount=sha256%3Aabc",
    ));
    let current = Uri::from_static("/v2/bucket/test/blobs/uploads");

    assert_eq!(
      original.path_and_query_relative(&current),
      "/v2/bucket/test/blobs/uploads/?mount=sha256%3Aabc"
    );
  }

  #[test]
  fn restores_multiple_trailing_slashes() {
    let original = PreNormalizeUri(Uri::from_static(
      "/api/cluster/registry/v2/bucket/test/blobs/uploads//",
    ));
    let current = Uri::from_static("/v2/bucket/test/blobs/uploads");

    assert_eq!(
      original.path_and_query_relative(&current),
      "/v2/bucket/test/blobs/uploads//"
    );
  }

  #[test]
  fn preserves_path_without_trailing_slash_or_query() {
    let original = PreNormalizeUri(Uri::from_static(
      "/api/cluster/registry/v2/bucket/test/manifests/latest",
    ));
    let current = Uri::from_static("/v2/bucket/test/manifests/latest");

    assert_eq!(
      original.path_and_query_relative(&current),
      "/v2/bucket/test/manifests/latest"
    );
  }

  #[test]
  fn preserves_root_path_and_query() {
    let original = PreNormalizeUri(Uri::from_static("/api/cluster/registry/v2/?bucket=test"));
    let current = Uri::from_static("/v2");

    assert_eq!(
      original.path_and_query_relative(&current),
      "/v2/?bucket=test"
    );
  }

  #[test]
  fn request_helper_prefers_pre_normalize_uri_extension() {
    let mut req = Request::builder()
      .method(Method::POST)
      .uri("http://registry.example/v2/bucket/test/blobs/uploads")
      .body(())
      .unwrap();
    req
      .extensions_mut()
      .insert(PreNormalizeUri(Uri::from_static(
        "/api/cluster/registry/v2/bucket/test/blobs/uploads/?mount=sha256%3Aabc",
      )));

    assert_eq!(
      path_and_query(&req),
      "/v2/bucket/test/blobs/uploads/?mount=sha256%3Aabc"
    );
  }

  #[test]
  fn request_helper_fallback_uses_path_and_query_for_absolute_uri() {
    let req = Request::builder()
      .uri("http://registry.example/v2/bucket/test/manifests/latest?x=1")
      .body(())
      .unwrap();

    assert_eq!(path_and_query(&req), "/v2/bucket/test/manifests/latest?x=1");
  }
}
