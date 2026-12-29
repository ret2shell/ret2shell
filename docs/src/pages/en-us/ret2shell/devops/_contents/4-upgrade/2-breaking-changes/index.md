---
title: Breaking Changes
date: 2026-09-26T00:00:00+08:00
versions: ["3.8+"]
keywords: ["ret2shell", "devops", "maintainance", "upgrade", "breaking changes"]
license: R2SPL
licenseLink: /en-us/ret2shell/license
---

This page lists changes that require manual intervention, script adjustments or extra attention during upgrades. Database schema changes are applied automatically by migrations on platform startup and usually need no manual SQL.

## Unreleased

### macOS x86_64 prebuilt binaries discontinued

Releases will no longer build the `x86_64-apple-darwin` target. If you still run the platform on an Intel Mac, build from source or move to Apple Silicon and use the `aarch64-apple-darwin` binary.

## 3.12.0 (2026-09-25)

### Release assets renamed

The Helm chart package was renamed from `ret2shell-<version>.tgz` to `helm-chart-<version>.tgz`, and new `web-dist-<version>.tgz` and `r2s-server-<version>-<target>` assets were introduced. Download URLs, checksum file names and hard-coded paths in upgrade scripts must be updated accordingly:

```bash
# old
curl -fLO "https://github.com/ret2shell/ret2shell/releases/download/${R2S_VERSION}/ret2shell-${R2S_VERSION}.tgz"

# new
curl -fLO "https://github.com/ret2shell/ret2shell/releases/download/${R2S_VERSION}/helm-chart-${R2S_VERSION}.tgz"
```

### Prerequisite submission gating

Since `3.12.0`, challenges with configured prerequisites reject submissions from teams that have not met them (HTTP 403, asking the team to finish the prerequisites first). Game administrators are exempt from gating. If you add prerequisites to already-open challenges mid-game, new submissions from teams will be gated — proceed carefully.

Milestone bonuses count directly towards team totals and affect the scoreboard; adding or editing milestones during a published game changes the ranking, so proceed carefully as well.

> [!IMPORTANT]
>
> The `3.12.0` migration automatically creates the `challenge_milestone` table and adds the `prerequisites`, `unlock_limit` and `avatar` columns to the challenge table — no manual action required. Still, back up the database before upgrading as usual.
