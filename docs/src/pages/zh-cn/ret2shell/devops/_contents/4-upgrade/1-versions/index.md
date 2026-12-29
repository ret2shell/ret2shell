---
title: 版本升级记录
date: 2026-09-26T00:00:00+08:00
versions: ["3.8+"]
keywords: ["ret2shell", "devops", "maintainance", "upgrade"]
license: R2SPL
licenseLink: /zh-cn/ret2shell/license
---

本页按版本汇总回归终端的用户侧、运维侧与开发侧变更。`3.11.3` 及更早版本的发布记录参见 [GitHub Releases](https://github.com/ret2shell/ret2shell/releases)。

## 未发布

### 用户侧变更

- 里程碑编辑器体验优化：里程碑编辑对话框新增删除按钮；自动排布会把 tag 相近的挑战排在相邻位置；里程碑节点标题改为金色，便于与挑战节点区分。
- 提交事件（`SubmissionEvent`）在队伍首次解出题目时新增 `milestones` 字段，列出本次提交新达成的里程碑，供事件订阅方（如直播推送、机器人）使用。

### 运维侧变更

- Release 不再提供 macOS x86_64（`x86_64-apple-darwin`）预编译二进制；Intel Mac 用户请从源码构建，或迁移到 Apple Silicon（`aarch64-apple-darwin`）。

## 3.12.0（2026-09-25）

### 用户侧变更

- 新增挑战前置条件与里程碑体系（#489）：
  - 挑战可配置前置挑战（`prerequisites`）与解锁数量（`unlock_limit`），未满足前置条件的队伍提交 flag 会被拒绝，并提示先完成前置挑战；
  - 比赛可配置里程碑：设定前置挑战、解锁数量与固定加分（`bonus_score`），队伍达成后在常规得分之外额外获得固定加分，计入队伍总分；
  - 前置关系与里程碑在赛题编辑器中以有向图管理，支持拖拽连线、解锁数量滑块与批量保存。
- 挑战支持配置图标（avatar）。
- 题目分数衰减上限放宽到 200。
- 支持为题目容器选择 Kubernetes 镜像拉取策略（#470）。

### 运维侧变更

- Release 资产更名与扩充：Helm Chart 包更名为 `helm-chart-<version>.tgz`（旧名 `ret2shell-<version>.tgz`）；新增 `web-dist-<version>.tgz` 前端静态包与 `r2s-server-<version>-<target>` 预编译二进制，均附带同名 `.sha256`。引用旧文件名的升级脚本需要同步更新，参见[破坏性变更](/zh-cn/ret2shell/devops/4-upgrade/2-breaking-changes)。
- Helm Chart 支持 challenge 独立集群配置（#457）；平台服务新增 `clusterIP` 暴露模式（#458）。
- 新增 registry push CI，发布流程同时推送容器镜像（#406）。

### 开发侧变更

- sea-orm 升级到 2.0（#450）。
- Checker 脚本支持 Rune 返回值解析（#459）。
- 查询带认证的 registry 时附带 basic auth（#473）。

### 修复

- 认证失败后自动刷新验证码（#496）。
- 修复 ky 请求体竞态导致的超时。
- 允许较长的 OAuth 提供方门户 URL（#477）。
- 修复队伍重命名次数不受限制的问题。
- 对齐 katex 与 rehype-katex 版本修复 lockfile（#487）。
