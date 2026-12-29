---
title: 版本升级与迁移
date: 2026-01-29T01:10:19+08:00
versions: ["3.8+"]
keywords: ["ret2shell", "devops", "maintainance", "upgrade"]
license: R2SPL
licenseLink: /zh-cn/ret2shell/license
---

本分区说明回归终端的版本发布节奏、历史变更记录、破坏性变更以及在不同部署方式下的升级与迁移流程。

> [!IMPORTANT]
>
> 升级操作通常涉及数据库迁移、配置文件结构变化和持久化数据格式变化。无论使用哪种部署方式，升级前都应先备份 PostgreSQL 与平台数据目录，并确认回滚路径。

## 文档分区

1. [版本升级记录](/zh-cn/ret2shell/devops/4-upgrade/1-versions)：按版本汇总功能修复、用户侧变更与开发侧变更。
2. [破坏性变更](/zh-cn/ret2shell/devops/4-upgrade/2-breaking-changes)：列出必须人工干预的配置或行为变更，以及对应的迁移示例。

## 升级流程入口

回归终端支持多种部署形态，不同形态的升级入口不同：

| 部署方式            | 升级入口                              | 详细说明                                                                                    |
| ------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------- |
| Helm 集群内部署     | `helm upgrade` + 新版 Chart 与 values | 参见 [日常维护 / 组件升级](/zh-cn/ret2shell/devops/3-maintainance) 中“手动集群内部署”一节。 |
| ret2boot 部署       | `ret2boot update`                     | 参见 [日常维护 / 通过 ret2boot 部署](/zh-cn/ret2shell/devops/3-maintainance)。              |
| 裸机 / systemd 部署 | 替换二进制、前端静态文件与配置        | 参见 [日常维护 / 纯裸机部署](/zh-cn/ret2shell/devops/3-maintainance)。                      |
| Docker Compose 部署 | 更新 `.env` 中的镜像版本并重建容器    | 参见 [日常维护 / Docker Compose 部署](/zh-cn/ret2shell/devops/3-maintainance)。             |

## 通用升级前准备

1. **保存当前配置**：记录当前 Helm values、ret2boot 配置或 Compose 环境变量。
2. **备份数据库**：使用 `pg_dump` 导出 PostgreSQL 数据。
3. **备份平台数据目录**：包括 `bucket`、`media`、`log`、`captures` 等目录，或对应的持久卷快照。
4. **阅读版本说明**：重点查看目标版本的 [破坏性变更](/zh-cn/ret2shell/devops/4-upgrade/2-breaking-changes)。
5. **规划回滚**：程序版本通常可以回滚，但已执行的数据库迁移、外部组件升级和 PVC 数据格式变化不会自动回退。

## 版本号说明

回归终端版本号采用语义化版本格式：`主版本.次版本.修订号`。当前仓库版本为 `3.12.0`。

- 修订号更新通常只包含 Bug 修复与小功能改进，可直接滚动升级。
- 次版本更新可能引入新功能、配置项调整或破坏性变更，升级前需要阅读 CHANGELOG。
- 主版本更新通常意味着重大架构变化，需要按官方迁移文档执行。

> [!TIP]
>
> 你可以在平台启动日志、`/api/ping` 响应、Helm Chart `Chart.yaml` 以及 `Cargo.toml` / `web/package.json` 中查看当前版本号。
