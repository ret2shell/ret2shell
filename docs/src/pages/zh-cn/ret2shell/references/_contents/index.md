---
title: HTTP API 参考
date: 2026-04-02T00:00:00+08:00
versions: ["3.8+"]
keywords: ["ret2shell", "api", "http", "reference"]
license: R2SPL
licenseLink: /zh-cn/ret2shell/license
---

> [!TIP] 欢迎查阅回归终端的 API 参考手册！
>
> 此文档记录了 HTTP / WebSocket 接口、字段约定、中间件行为与错误语义。当你需要为回归终端做出代码贡献，或者围绕回归终端开发第三方组件时，可以直接把这里当成路由入口索引。

> [!IMPORTANT]
>
> 本项目欢迎大家踊跃发起代码贡献！希望大家可以一起将其建设为更加优秀的训练与竞赛平台。
>
> 同时，本项目作者并不介意其他平台开发者借鉴本平台的架构思路、参考实现代码等等，也十分欢迎一起交流开发。
>
> 作为开源项目，我们希望这件作品可以以任何形式推动人类社会的小小进步，而非以保守封闭的态度来争夺市场。即便它后续没落了，至少在架构探索与实现上也能留下一些技术痕迹。

> [!DANGER]
> 虽然秉承开放的态度，也还请在 **复制代码 / 用 AI 提炼代码** 时注意遵守本项目的开源协议与附加条款（思路参考不受此限制）。
>
> 对于使用本项目进行套壳贩售 / 竞标、违反基于 GPL-3.0 衍生的开源协议规范、在入口设定付费操作、拒绝开源等行为，我们保留追诉的一切权利。

## 基本约定

- 所有路径均以 `${API_BASE}` 为前缀，该值来自 `SERVER_CONFIG.api_base_path`，默认通常为 `/api`。
- 当前后端路由没有单独的 `/v1` 前缀，兼容性主要跟随 Ret2Shell 的版本演进。
- 每张接口卡片都固定展示 `method`、`uri`、可选的 `query` / `body`、`response`、`errors`，并额外标出认证行为与数据装载行为。

## Middleware

### 认证与权限

<h4 id="public">Public</h4>

无需登录即可访问，是否真正放行由 handler 内部逻辑决定。

<h4 id="guest-aware">Guest-aware</h4>

路由层不强制登录，调用者身份只影响过滤、脱敏和分支行为。

<h4 id="basic">Basic</h4>

需要已登录用户。

<h4 id="verified">Verified</h4>

需要已登录且邮箱验证已完成的用户。

<h4 id="basic-verified">Basic + Verified</h4>

需要同时通过登录态与邮箱验证检查。

<h4 id="permission-user">Permission::User</h4>

需要平台级用户管理权限。

<h4 id="permission-bulletin">Permission::Bulletin</h4>

需要公告管理权限。

<h4 id="permission-calendar">Permission::Calendar</h4>

需要日历管理权限。

<h4 id="permission-wiki">Permission::Wiki</h4>

需要 Wiki 管理权限。

<h4 id="permission-game">Permission::Game</h4>

需要比赛级管理权限，用于镜像仓库等受限资源。

<h4 id="permission-host">Permission::Host</h4>

需要创建与管理比赛的 Host 权限。

<h4 id="permission-devops">Permission::DevOps</h4>

需要平台运维权限。

<h4 id="permission-statistics">Permission::Statistics</h4>

需要平台级统计与日志查看权限。

<h4 id="statistics-devops">Statistics | DevOps</h4>

需要 `Permission::Statistics` 或 `Permission::DevOps` 之一。

<h4 id="institute-token">Institute Token</h4>

依赖原始 Bearer Token 解析出的机构身份，而不是常规用户登录态。

<h4 id="game-access-required">game_access_required</h4>

在比赛实体加载后检查当前用户是否可以进入该比赛上下文。

<h4 id="challenge-access-required">challenge_access_required</h4>

在比赛可访问基础上继续检查题目可见性、发布时间与队伍状态。

<h4 id="game-admin-required">game_admin_required</h4>

要求当前用户拥有 `Permission::Game` 且属于比赛管理员列表。

<h4 id="internal-hook-auth">Internal Hook Auth</h4>

要求请求来自本机，并命中缓存中的一次性 `session` 与 `auth` 校验值。

### 数据装载

<h4 id="prepare-user-info">prepare_user_info</h4>

将当前 token 对应的用户实体加载到上下文，供 handler 直接使用。

<h4 id="prepare-data-institute">prepare_data!(institute)</h4>

根据路径参数加载机构实体，并写入 tracing 上下文。

<h4 id="prepare-data-user">prepare_data!(user)</h4>

根据路径参数加载目标用户实体，并写入 tracing 上下文。

<h4 id="prepare-data-game">prepare_data!(game)</h4>

根据路径参数加载比赛实体，并写入 tracing 上下文。

<h4 id="prepare-team-info">prepare_team_info</h4>

解析当前用户在目标比赛中的队伍上下文，结果可能为空。

<h4 id="prepare-data-challenge">prepare_data!(challenge)</h4>

根据路径参数加载题目实体，并写入 tracing 上下文。

<h4 id="prepare-data-team">prepare_data!(team)</h4>

根据路径参数加载目标队伍实体，并写入 tracing 上下文。

<h4 id="prepare-data-notification">prepare_data!(notification)</h4>

根据路径参数加载比赛通知实体，并写入 tracing 上下文。

<h4 id="prepare-data-audit">prepare_data!(audit)</h4>

根据路径参数加载审核记录实体，并写入 tracing 上下文。

## 使用方式

- 先从左侧文档树进入目标模块，再根据每个端点卡片查看 query、body 与 response。
- 如果某个接口返回的是流、代理响应或 WebSocket 升级，卡片会在 `Response` 中直接标注对应的返回类型。
- `account`、`cluster`、`game` 这类页面会继续按源码中的子模块分组，便于从路由实现反查到文档。
