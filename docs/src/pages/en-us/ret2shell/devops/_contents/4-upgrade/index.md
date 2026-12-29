---
title: Version Upgrades and Migration
date: 2026-01-29T01:10:19+08:00
versions: ["3.8+"]
keywords: ["ret2shell", "devops", "maintainance", "upgrade"]
license: R2SPL
licenseLink: /en-us/ret2shell/license
---

This section describes Ret2Shell's release cadence, historical change log, breaking changes, and upgrade and migration flows under different deployment methods.

> [!IMPORTANT]
>
> Upgrade operations usually involve database migrations, configuration file structure changes, and persistent data format changes. Regardless of deployment method, back up PostgreSQL and the platform data directory before upgrading, and confirm the rollback path.

## Document Sections

1. [Version Upgrade Records](/en-us/ret2shell/devops/4-upgrade/1-versions): summarize fixes, user-side changes, and developer-side changes by version.
2. [Breaking Changes](/en-us/ret2shell/devops/4-upgrade/2-breaking-changes): list configuration or behavior changes that require manual intervention, and corresponding migration examples.

## Upgrade Flow Entry Points

Ret2Shell supports multiple deployment forms, and the upgrade entry points differ by form:

| Deployment Method               | Upgrade Entry                                         | Detailed Description                                                                                                                |
| ------------------------------- | ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Helm in-cluster deployment      | `helm upgrade` + new Chart and values                 | See the "Manual In-Cluster Deployment" section in [Daily Maintenance / Component Upgrades](/en-us/ret2shell/devops/3-maintainance). |
| ret2boot deployment             | `ret2boot update`                                     | See [Daily Maintenance / ret2boot Deployment](/en-us/ret2shell/devops/3-maintainance).                                              |
| Bare metal / systemd deployment | Replace binary, front-end static files, and config    | See [Daily Maintenance / Pure Bare Metal Deployment](/en-us/ret2shell/devops/3-maintainance).                                       |
| Docker Compose deployment       | Update image version in `.env` and rebuild containers | See [Daily Maintenance / Docker Compose Deployment](/en-us/ret2shell/devops/3-maintainance).                                        |

## General Pre-Upgrade Preparation

1. **Save current configuration**: Record current Helm values, ret2boot configuration, or Compose environment variables.
2. **Back up database**: Export PostgreSQL data using `pg_dump`.
3. **Back up platform data directory**: Including `bucket`, `media`, `log`, `captures` directories, or corresponding persistent volume snapshots.
4. **Read version notes**: Focus on [Breaking Changes](/en-us/ret2shell/devops/4-upgrade/2-breaking-changes) for the target version.
5. **Plan rollback**: Program versions can usually be rolled back, but executed database migrations, external component upgrades, and PVC data format changes will not automatically roll back.

## Version Number Explanation

Ret2Shell version numbers follow semantic versioning: `major.minor.patch`. The current repository version is `3.12.0`.

- Patch updates usually only contain bug fixes and small feature improvements and can be rolled out directly.
- Minor updates may introduce new features, configuration adjustments, or breaking changes; read the CHANGELOG before upgrading.
- Major updates usually mean significant architectural changes and require following official migration documentation.

> [!TIP]
>
> You can view the current version number in platform startup logs, `/api/ping` response, Helm Chart `Chart.yaml`, and `Cargo.toml` / `web/package.json`.
