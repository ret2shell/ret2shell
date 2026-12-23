use axum::http::Uri;

/// Stores the request URI captured before trailing-slash normalization.
///
/// Axum's nested routers strip route prefixes from [`Uri`], so this stores the
/// full original URI and lets handlers reconstruct the path and query relative
/// to their current nested router.
#[derive(Clone, Debug)]
pub struct OriginalUri(pub Uri);

impl OriginalUri {
  /// Returns the original path and query relative to the current nested router.
  ///
  /// `current_uri` must be the normalized URI visible in the handler. Path
  /// normalization only changes leading/trailing slashes and keeps the query,
  /// so restoring the original trailing slashes and query is sufficient.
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
