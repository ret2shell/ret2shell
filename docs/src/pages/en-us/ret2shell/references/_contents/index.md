---
title: HTTP API Reference
date: 2026-04-02T00:00:00+08:00
versions: ["3.8+"]
keywords: ["ret2shell", "api", "http", "reference"]
license: R2SPL
licenseLink: /en-us/ret2shell/license
---

> [!TIP] Welcome to the Ret2Shell API reference.
>
> This guide records HTTP / WebSocket interfaces, field conventions, middleware behavior, and error semantics. If you want to contribute code to Ret2Shell or build third-party integrations around it, this is the route-level entry index to start from.

> [!IMPORTANT]
>
> Code contributions are always welcome. The goal is to keep evolving Ret2Shell into a stronger training and competition platform together.
>
> The author is also fine with other platform developers learning from the architecture and implementation ideas here, and is happy to communicate openly.
>
> As an open-source project, the hope is that this work can push technology forward in any form instead of being trapped in a closed, defensive market mindset.

> [!DANGER]
> Even with that open attitude, please still respect the project license and its additional terms when you **copy code / distill code with AI**. Architecture ideas themselves are not restricted in the same way.
>
> For shell resale / tender abuse, violations of the GPL-3.0-derived open-source license, paid gates at the product entry, refusal to publish required source, and similar behavior, we reserve every right to pursue the matter.

## Conventions

- Every path is shown with the `${API_BASE}` prefix, which comes from `SERVER_CONFIG.api_base_path` and is commonly `/api`.
- The backend router tree does not expose a separate `/v1` namespace; compatibility follows the Ret2Shell release line itself.
- Every endpoint card always shows `method`, `uri`, optional `query` / `body`, `response`, and `errors`, plus explicit authentication and data-loading behavior.

## Middleware

### Auth And Permissions

<h4 id="public">Public</h4>

No login is required; any deeper gate is enforced inside the handler.

<h4 id="guest-aware">Guest-aware</h4>

The route itself is open, but caller identity still changes filtering and desensitization.

<h4 id="basic">Basic</h4>

A logged-in user is required.

<h4 id="verified">Verified</h4>

The caller must be logged in and already email-verified.

<h4 id="basic-verified">Basic + Verified</h4>

Both the login and email-verification checks must pass.

<h4 id="permission-user">Permission::User</h4>

Requires platform-level user-management permission.

<h4 id="permission-bulletin">Permission::Bulletin</h4>

Requires bulletin-management permission.

<h4 id="permission-calendar">Permission::Calendar</h4>

Requires calendar-management permission.

<h4 id="permission-wiki">Permission::Wiki</h4>

Requires Wiki-management permission.

<h4 id="permission-game">Permission::Game</h4>

Requires game-management permission for protected resources such as registries.

<h4 id="permission-host">Permission::Host</h4>

Requires the ability to create and manage games.

<h4 id="permission-devops">Permission::DevOps</h4>

Requires platform operations permission.

<h4 id="permission-statistics">Permission::Statistics</h4>

Requires platform statistics and log access permission.

<h4 id="statistics-devops">Statistics | DevOps</h4>

Either `Permission::Statistics` or `Permission::DevOps` is accepted.

<h4 id="institute-token">Institute Token</h4>

The effective identity comes from the raw original bearer token, not from a normal user session.

<h4 id="game-access-required">game_access_required</h4>

After the game is loaded, the caller must be allowed to enter the game context.

<h4 id="challenge-access-required">challenge_access_required</h4>

Adds challenge visibility, release, and team-state checks on top of game access.

<h4 id="game-admin-required">game_admin_required</h4>

The caller must hold `Permission::Game` and also be listed as an admin of that game.

<h4 id="internal-hook-auth">Internal Hook Auth</h4>

The request must come from localhost and match one-time `session` and `auth` cache entries.

### Data Preparation

<h4 id="prepare-user-info">prepare_user_info</h4>

Loads the current token owner into the request context for direct handler use.

<h4 id="prepare-data-institute">prepare_data!(institute)</h4>

Loads the institute entity from the path parameter and records it in tracing context.

<h4 id="prepare-data-user">prepare_data!(user)</h4>

Loads the target user entity from the path parameter and records it in tracing context.

<h4 id="prepare-data-game">prepare_data!(game)</h4>

Loads the game entity from the path parameter and records it in tracing context.

<h4 id="prepare-team-info">prepare_team_info</h4>

Resolves the current caller team context inside the game; the result may be empty.

<h4 id="prepare-data-challenge">prepare_data!(challenge)</h4>

Loads the challenge entity from the path parameter and records it in tracing context.

<h4 id="prepare-data-team">prepare_data!(team)</h4>

Loads the target team entity from the path parameter and records it in tracing context.

<h4 id="prepare-data-notification">prepare_data!(notification)</h4>

Loads the notification entity from the path parameter and records it in tracing context.

<h4 id="prepare-data-audit">prepare_data!(audit)</h4>

Loads the audit entity from the path parameter and records it in tracing context.

## How To Read This Reference

- Start from the doc tree on the left, then drill into the endpoint cards for query, body, and response details.
- When a route returns a stream, a proxied upstream response, or a WebSocket upgrade, the `Response` section marks that return type directly.
- Pages such as `account`, `cluster`, and `game` stay grouped by the source modules in `routes`, so you can jump between the code and the docs without remapping the structure in your head.
