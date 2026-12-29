---
title: Platform Architecture Overview
date: 2026-01-28T19:20:46+08:00
versions: ["3.8+"]
keywords: ["ret2shell", "structure"]
license: R2SPL
licenseLink: /en-us/ret2shell/license
---

This page introduces the operational architecture of Ret2Shell, focusing on the relationship between the platform service and external components. Before deployment, you can use this page to confirm required services, optional services, external alternatives, and functional changes after disabling certain components. For specific installation commands, see the subsequent deployment guides.

## Core Boundary

The runtime core of Ret2Shell is the `ret2shell` platform service. The platform service provides web pages, HTTP API, WebSocket, image registry proxy, and challenge instance control interfaces externally, and connects to databases, caches, message queues, file storage, log systems, and Kubernetes clusters internally.

```text
Browser / Player / Admin
        |
        v
Gateway / Ingress / Nginx / Caddy
        |
        +--> static frontend
        |
        v
ret2shell platform service
        |
        +--> PostgreSQL          persistent platform data
        +--> Valkey / Redis      sessions, tokens, cache, rate limit
        +--> NATS JetStream      asynchronous jobs and event fanout
        +--> local / PVC files   game bucket, media, logs, captures
        +--> VictoriaLogs        optional centralized log query
        +--> Kubernetes API      optional dynamic challenge instances
        |       |
        |       +--> challenge Pods / Services in ret2shell-challenge
        |       +--> image pull from registry / Docker Hub / GHCR / Harbor
        |
        +--> registry API        optional managed challenge image upload/search
        +--> SMTP / captcha / OAuth providers as optional integrations
```

The platform service can run on bare metal, Docker Compose, or Kubernetes. Dynamic challenge environments are orchestrated by Kubernetes, and the platform service accesses the Kubernetes API via kubeconfig or in-cluster ServiceAccount. Platform services and challenge containers can be in the same cluster or deployed in different environments.

## Component Roles

| Component                    | Required                     | Relationship & Responsibilities                                                                                                                                                                         | Replacement & Shutdown Methods                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ---------------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ret2shell` platform service | Required                     | Carries front-end and back-end, permissions, competition logic, challenge instance control, script execution entry, and management API.                                                                 | Supports binary, container, and Helm deployment; front-end static files can be hosted by the platform's built-in static service or handed to Nginx, Caddy, Ingress, or CDN.                                                                                                                                                                                                                                                                          |
| PostgreSQL                   | Required                     | Saves persistent data such as users, teams, competitions, challenges, submissions, announcements, calendars, configuration, audit records, and OAuth bindings.                                          | Helm can use built-in PostgreSQL or point to a cloud database or self-managed database via `postgresql.mode = external`; this service must remain available.                                                                                                                                                                                                                                                                                         |
| Valkey / Redis               | Required                     | Saves session-related cache, one-time tokens, interface rate limiting state, some runtime cache, and short-term state.                                                                                  | Helm can use built-in Valkey or point to Redis/Valkey, Redis Cluster, or Sentinel services via `valkey.mode = external`; this service must remain available.                                                                                                                                                                                                                                                                                         |
| NATS JetStream               | Required                     | Provides background task and event queues; the platform uses it for email, event persistence, IP records, scoreboard updates, anomaly events, and other asynchronous flows.                             | Helm can use built-in NATS or point to an external NATS JetStream via `nats.mode = external`; this service must remain available.                                                                                                                                                                                                                                                                                                                    |
| File Storage                 | Required                     | `bucket` saves competition/challenge repositories, attachments, checker, static resources; `media` saves user-uploaded images; `log` and `captures` save local logs and packet capture/recording files. | Currently uses filesystem semantics. Bare metal can use local disks or mounted disks; in Kubernetes, PVC, CSI, NFS, and other persistent volumes are recommended; these directories need to be backed up together with the database.                                                                                                                                                                                                                 |
| Kubernetes                   | Optional                     | When challenges need online environments, the platform creates Pods and Services under the `ret2shell-challenge` namespace via the Kubernetes API, and cleans expired instances by labels.              | Can disable dynamic container capability by setting `[cluster].enabled = false`. The current version uses Kubernetes as the orchestration layer for dynamic challenge environments.                                                                                                                                                                                                                                                                  |
| Registry                     | Optional                     | Controlled image registry used for background upload, search, and proxy of challenge images; the platform can manage it via `/api/cluster/registry` and the `/v2` path exposed by the front gateway.    | Can deploy built-in `registry:3` with `registry.mode = internal`, or connect to Harbor, cloud vendor registries, or self-managed Docker Registry with `registry.mode = external`. When platform-managed images are not needed, set `registry.mode = disabled` or do not configure `[cluster.registry]`, and directly fill in external image addresses such as Docker Hub and GHCR in the challenge `env.toml` for Kubernetes nodes to pull directly. |
| VictoriaLogs                 | Optional                     | Receives platform structured logs, supporting background log retrieval, trace-based queries, and anomaly troubleshooting.                                                                               | Can use `victoriaLogs.mode = internal`, or point to existing VictoriaLogs with `victoriaLogs.mode = external`. After setting to `disabled`, the platform still writes local logs; centralized retrieval can be handled by Loki, ELK, cloud logs, or node-side collectors.                                                                                                                                                                            |
| Gateway / Reverse Proxy      | Recommended for production   | Uniformly exposes Web, API, WebSocket, large file uploads, and optional registry `/v2` proxy, while handling TLS, real IP, compression, and static files.                                               | Can use Nginx, Caddy, Kubernetes Ingress, cloud load balancers, or CDN origin; small-scale internal network tests can also directly expose the platform port.                                                                                                                                                                                                                                                                                        |
| SMTP                         | Optional                     | Sends registration verification, password recovery, and other emails.                                                                                                                                   | Email capability is disabled when `[email].enabled = false`; when enabled, standard SMTP services can be connected.                                                                                                                                                                                                                                                                                                                                  |
| Captcha Provider             | Optional                     | Platform has built-in PoW/image verification, and can also connect to reCAPTCHA v3 or hCaptcha.                                                                                                         | Can switch via `[captcha].validator` among `none`, `image`, `pow`, `recaptcha_v3`, `h_captcha`.                                                                                                                                                                                                                                                                                                                                                      |
| ret2script                   | Embedded capability          | `ret2shell` executes challenge checker, dynamic environment variable generation, traffic mapping scripts, and lifecycle scripts through the Rune/ret2script module.                                     | The platform service has the corresponding execution capability built-in; the `ret2script` CLI is mainly used by challenge authors to locally test `checker/main.rx`.                                                                                                                                                                                                                                                                                |
| ret2boot                     | Recommended deployment entry | Production-ready interactive installer responsible for pre-checks, Kubernetes/Helm/gateway/platform deployment planning, and state persistence.                                                         | Suitable for single-server quick deployment; no need to keep running after installation; complex scenarios can switch to manual binary, Docker Compose, or Helm deployment.                                                                                                                                                                                                                                                                          |

> [!IMPORTANT]
> "Built-in" means Helm or ret2boot can deploy these services together. PostgreSQL, Valkey, and NATS are required for operation and all support external deployment. Registry, VictoriaLogs, Kubernetes, SMTP, and Captcha Provider can be enabled, connected to external services, or disabled according to competition needs.

## Data and Control Flow

### Normal Access Path

When users access the platform, browser requests usually first reach the gateway. The gateway passes the `/` path to the static front end, and forwards `/api` and WebSocket requests to the `ret2shell` platform service. After enabling controlled registry, the gateway can also rewrite the Docker Registry standard `/v2` path to the platform's registry proxy interface.

After receiving a request, the platform reads business data from PostgreSQL, uses Valkey for login state, short-term tokens, and rate limiting state, and dispatches time-consuming or asynchronously propagated work to NATS JetStream. Background workers then pull tasks from NATS, such as sending emails, recording events, updating scoreboards, or writing IP access records.

### Challenge Repository and Files

Competition and challenge files depend on both the database and filesystem. The `bucket` directory saves challenge structure, descriptions, attachments, checker, environment configuration, and Git records; the `media` directory saves platform-uploaded images; local logs, packet captures, and recording files land in their configured directories respectively. For disaster recovery, PostgreSQL and these persistent directories need to be included in the same recovery point.

### Dynamic Challenge Environment

When a challenge is configured with an online environment and `[cluster].enabled = true`, the platform reads the challenge `env.toml`, first uses ret2script/Rune to execute `environ()` to generate dynamic environment variables, then creates a Pod and Service in Kubernetes. The Pod uses the image address configured in the challenge, and the Service chooses `NodePort` or `ClusterIP` based on external exposure requirements.

The platform labels Pods and Services with `ret.sh.cn/*` tags for querying and cleaning by user, team, competition, challenge, and traffic token. On startup, the platform also ensures the existence of the `ret2shell-challenge` namespace and creates the default `internet-disabled` network policy to restrict challenge instances marked as not internet-accessible.

After configuring a traffic script, the platform passes Kubernetes Service information to the script's `expose()` function, which returns the user-visible access address. This script can connect to your own gateway, port mapping, reverse proxy, frp, cloud load balancer, or DNS rules; the platform only hands the real state from the Kubernetes layer to the script.

### Image Sources

Registry is an optional image management component. When enabled, the platform can provide image upload, repository search, and `/v2` proxy capabilities, suitable for scenarios where competition images are managed within the platform permission system. The built-in registry is the default implementation provided by Helm/ret2boot; external Harbor, cloud image registries, and private Docker Registry can also play the same role.

When platform-managed images are not needed, the registry can be directly disabled. In this case, challenge environments can still run as long as the image address in `env.toml` can be pulled by Kubernetes nodes, for example `docker.io/library/nginx:latest`, `ghcr.io/org/challenge:tag`, or private registry addresses. Private registry authentication should be handled through Kubernetes image pull secrets and referenced in the challenge environment configuration.

### Logs and Audit

The platform always writes local logs. After configuring VictoriaLogs, structured logs are also batched to VictoriaLogs, and the background log query interface proxies LogSQL queries. Events in NATS are used for internal platform state propagation and business event persistence; VictoriaLogs is for operations retrieval, and NATS is for internal platform asynchronous flows.

After disabling VictoriaLogs, you can still observe services through local files, node log collectors, or third-party log platforms. Formal competitions usually recommend retaining a centralized log solution, especially when dynamic environments, image uploads, or multi-admin collaboration are enabled.

## Common Deployment Forms

### All Running in Kubernetes

This is the mode most completely covered by the Helm chart by default. `ret2shell`, PostgreSQL, Valkey, NATS, registry, VictoriaLogs, and persistent volumes are all managed by the same Helm release, and the platform controls the challenge namespace through the in-cluster ServiceAccount. It is suitable for deployments that have accepted the Kubernetes operations model and want to put platform and challenge compute in the same resource pool.

### Platform Outside Cluster, Challenges in Kubernetes

The platform can run on bare metal or Docker Compose, accessing an external Kubernetes cluster via kubeconfig. This mode is suitable for placing platform services, databases, and object files on a stable host, while delegating challenge container scheduling to an independent cluster. At this time, special attention must be paid to network connectivity from the platform to the Kubernetes API, registry, VictoriaLogs, database, cache, and queue.

### Dynamic Challenge Environment Disabled

When competition challenges do not need online containers, you can disable `[cluster].enabled`. The platform can still carry accounts, teams, announcements, Wiki, attachments, submissions, scoring, and static challenge content; "start instance", "container logs", and "traffic mapping" functions are deactivated along with dynamic container capability. In this mode, the registry can usually also be disabled, removing the image registry from the platform runtime path.

### Using ret2boot for Bootstrap

ret2boot is designed to converge the above deployment choices into an interactive installation flow: it collects public entry, TLS, service deployment mode, storage mode, Kubernetes distribution, and Helm values, then executes pre-checks, cluster initialization, gateway deployment, and platform installation. It can generate plans with built-in, external, or disabled optional components. After installation, the platform runtime still follows the component relationships described on this page.
