---
title: 版本升级记录
date: 2026-09-26T00:00:00+08:00
versions: ["3.8+"]
keywords: ["ret2shell", "devops", "maintainance", "upgrade"]
license: R2SPL
licenseLink: /en-us/ret2shell/license
---

This page summarizes user-facing, operation-facing and development-facing changes per version of Ret2Shell. Release notes for `3.11.3` and earlier can be found on [GitHub Releases](https://github.com/ret2shell/ret2shell/releases).

## Unreleased

### User-facing changes

- Milestone editor improvements: the milestone edit dialog now offers a delete button; the auto layout clusters challenges with similar tags next to each other; milestone node titles are now gold to stand out from challenge nodes.
- The submission event (`SubmissionEvent`) now carries a `milestones` field when a team solves a challenge for the first time, listing the milestones newly achieved by that submission, for event subscribers (live pushes, bots, etc.).

### Operation-facing changes

- Releases no longer ship prebuilt macOS x86_64 (`x86_64-apple-darwin`) binaries; Intel Mac users should build from source or move to Apple Silicon (`aarch64-apple-darwin`).

## 3.12.0 (2026-09-25)

### User-facing changes

- Challenge prerequisites and milestones (#489):
  - Challenges can declare prerequisite challenges (`prerequisites`) and an unlock count (`unlock_limit`); teams that have not met the prerequisites are rejected when submitting a flag and asked to finish the prerequisites first;
  - Games can configure milestones: a prerequisite set, an unlock count and a static bonus (`bonus_score`); once achieved, the team earns the fixed bonus on top of regular scoring, and it counts towards the team total;
  - Prerequisites and milestones are managed as a directed graph in the challenge editor, with drag-to-connect edges, an unlock-limit slider and batch saving.
- Challenges support a configurable icon (avatar).
- The challenge score decay limit is raised to 200.
- Kubernetes image pull policies can be selected per challenge container (#470).

### Operation-facing changes

- Release assets are renamed and extended: the Helm chart package is now `helm-chart-<version>.tgz` (previously `ret2shell-<version>.tgz`); new `web-dist-<version>.tgz` static bundles and `r2s-server-<version>-<target>` prebuilt binaries are published, each with a same-named `.sha256`. Upgrade scripts referencing the old names must be updated; see [breaking changes](/en-us/ret2shell/devops/4-upgrade/2-breaking-changes).
- The Helm chart supports a dedicated challenge cluster configuration (#457); the platform service gained a `clusterIP` exposure mode (#458).
- A registry push CI now also publishes container images on release (#406).

### Development-facing changes

- sea-orm upgraded to 2.0 (#450).
- Checker scripts support Rune return value parsing (#459).
- Basic auth is sent when querying an authenticated registry (#473).

### Fixes

- Refresh the captcha after authentication errors (#496).
- Fix a ky request body race that caused timeouts.
- Allow long OAuth provider portal URLs (#477).
- Fix unlimited team renames.
- Align katex with rehype-katex to fix the lockfile (#487).
