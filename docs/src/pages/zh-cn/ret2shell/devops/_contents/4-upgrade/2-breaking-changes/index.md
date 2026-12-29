---
title: 破坏性变更
date: 2026-09-26T00:00:00+08:00
versions: ["3.8+"]
keywords: ["ret2shell", "devops", "maintainance", "upgrade", "breaking changes"]
license: R2SPL
licenseLink: /zh-cn/ret2shell/license
---

本页列出升级时需要人工干预、调整脚本或注意行为变化的条目。数据库结构变更由平台启动时的迁移自动完成，通常无需手工执行 SQL。

## 未发布

### macOS x86_64 预编译二进制停止提供

Release 将不再构建 `x86_64-apple-darwin` 目标。仍需在 Intel Mac 上运行平台的用户请从源码构建，或迁移到 Apple Silicon 并使用 `aarch64-apple-darwin` 二进制。

## 3.12.0（2026-09-25）

### Release 资产更名

Helm Chart 包从 `ret2shell-<version>.tgz` 更名为 `helm-chart-<version>.tgz`，同时新增 `web-dist-<version>.tgz` 与 `r2s-server-<version>-<target>` 资产。下载 URL、校验和文件名以及升级脚本中的硬编码路径都需要同步更新：

```bash
# 旧
curl -fLO "https://github.com/ret2shell/ret2shell/releases/download/${R2S_VERSION}/ret2shell-${R2S_VERSION}.tgz"

# 新
curl -fLO "https://github.com/ret2shell/ret2shell/releases/download/${R2S_VERSION}/helm-chart-${R2S_VERSION}.tgz"
```

### 前置条件提交门控

从 `3.12.0` 起，配置了前置挑战的题目会拒绝未满足前置条件的队伍提交（HTTP 403，提示先完成前置挑战）。比赛管理员不受门控限制。若在比赛进行中为已解开的题目补充前置条件，队伍的新提交会被门控，请谨慎操作。

里程碑加分直接计入队伍总分并影响排行榜，已发布的比赛中新增或修改里程碑会改变排名，同样请谨慎操作。

> [!IMPORTANT]
>
> `3.12.0` 的迁移会自动创建 `challenge_milestone` 表，并为挑战表补充 `prerequisites`、`unlock_limit` 与 `avatar` 字段，无需手工干预。升级前仍建议按惯例备份数据库。
