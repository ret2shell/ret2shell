---
title: Bare Metal / systemd Deployment
date: 2026-01-28T19:20:46+08:00
versions: ["3.8+"]
keywords: ["ret2shell", "deployments", "baremetal", "systemd"]
license: R2SPL
licenseLink: /en-us/ret2shell/license
---

This page describes deploying Ret2Shell platform services and base components directly on a Linux host using systemd. This method does not rely on Docker Compose or Helm to manage platform services, and is suitable for environments that want explicit control over binaries, configuration files, data directories, and systemd units.

Dynamic challenge containers still depend on Kubernetes. For Kubernetes control plane, worker nodes, Pod CIDR, node labels, and image registry preparation, please first read [Environment Preparation](/en-us/ret2shell/devops/1-deployments/0-environment). This page only explains how the platform host connects to an already-prepared Kubernetes cluster via kubeconfig.

> [!IMPORTANT] Production Boundary
>
> Bare metal / systemd deployment can be used in production. It delegates platform services, databases, cache, queue, registry, and log components to host systemd management, with direct troubleshooting paths and clear backup boundaries. Its limitations are similar to Docker Compose: these base components are not scheduled by Kubernetes, so you cannot use Kubernetes for unified Pod scheduling, PVC binding, rolling releases, and node failure migration. Kubernetes is only responsible for running challenge pods.

## Directory Planning

We recommend following a Linux FHS style, separating programs, configuration, dynamic data, and logs:

| Path                                     | Contents                                                        | Permission Recommendation |
| ---------------------------------------- | --------------------------------------------------------------- | ------------------------- |
| `/usr/local/bin/r2s-server`              | Ret2Shell platform service binary.                              | `root:root`, `0755`.      |
| `/usr/local/bin/nats-server`             | Optional, local NATS JetStream binary.                          | `root:root`, `0755`.      |
| `/usr/local/bin/registry`                | Optional, local Docker Distribution registry binary.            | `root:root`, `0755`.      |
| `/usr/local/bin/victoria-logs`           | Optional, local VictoriaLogs binary.                            | `root:root`, `0755`.      |
| `/usr/local/share/ret2shell/web`         | Front-end static files.                                         | `root:root`, `0755`.      |
| `/etc/ret2shell/config.toml`             | Platform main configuration file.                               | `root:ret2shell`, `0640`. |
| `/etc/ret2shell/kubeconfig.yaml`         | External Kubernetes kubeconfig.                                 | `root:ret2shell`, `0640`. |
| `/etc/ret2shell/sensitive_word_list.txt` | Sensitive word file.                                            | `root:ret2shell`, `0640`. |
| `/etc/ret2shell/registry/config.yml`     | Optional, local registry configuration.                         | `root:ret2shell`, `0640`. |
| `/var/lib/ret2shell/bucket`              | Challenge repository, attachments, checker, environment config. | `ret2shell:ret2shell`.    |
| `/var/lib/ret2shell/media`               | User-uploaded media files.                                      | `ret2shell:ret2shell`.    |
| `/var/lib/ret2shell/captures`            | Dynamic challenge interaction capture data.                     | `ret2shell:ret2shell`.    |
| `/var/lib/ret2shell/nats`                | Optional, NATS JetStream data.                                  | `ret2shell:ret2shell`.    |
| `/var/lib/ret2shell/registry`            | Optional, challenge image registry data.                        | `ret2shell:ret2shell`.    |
| `/var/lib/ret2shell/victoria-logs`       | Optional, VictoriaLogs data.                                    | `ret2shell:ret2shell`.    |
| `/var/log/ret2shell`                     | Platform local logs.                                            | `ret2shell:ret2shell`.    |

When PostgreSQL and Valkey are installed via distribution packages, we recommend using the distribution's default data directories first, such as Debian/Fedora PostgreSQL, Arch Linux `/var/lib/postgres/data`, and the default directory configured by the distribution for Valkey. Their backup and migration are handled according to the corresponding distribution services. When using dedicated data disks, place the database default data directory and `/var/lib/ret2shell` on the same reliable SSD or independent volume.

Create system user and directories:

```bash
NOLOGIN="$(command -v nologin || echo /bin/false)"

sudo useradd --system \
  --home-dir /var/lib/ret2shell \
  --shell "$NOLOGIN" \
  ret2shell

sudo install -d -o root -g ret2shell -m 0750 /etc/ret2shell
sudo install -d -o root -g ret2shell -m 0750 /etc/ret2shell/registry
sudo install -d -o root -g root -m 0755 /usr/local/share/ret2shell/web
sudo install -d -o ret2shell -g ret2shell -m 0750 \
  /var/lib/ret2shell \
  /var/lib/ret2shell/bucket \
  /var/lib/ret2shell/media \
  /var/lib/ret2shell/captures \
  /var/lib/ret2shell/nats \
  /var/lib/ret2shell/registry \
  /var/lib/ret2shell/victoria-logs \
  /var/log/ret2shell
```

If the `ret2shell` user already exists on the system, you can skip `useradd`, but confirm it can read `/etc/ret2shell` and write to `/var/lib/ret2shell` and `/var/log/ret2shell`.

## Installing Distribution Components

The platform host needs at least PostgreSQL, a Valkey/Redis protocol cache, Nginx, Git, and skopeo. `skopeo` is used by the platform to push uploaded challenge image archives to the registry.

### Debian / Ubuntu

```bash
sudo apt update
sudo apt install -y \
  curl ca-certificates git openssl rsync skopeo nginx \
  postgresql postgresql-client \
  valkey-server

sudo systemctl enable --now postgresql
sudo systemctl enable --now valkey-server
sudo systemctl enable --now nginx
```

Older Debian or Ubuntu may only provide `redis-server`. In this case, you can install `redis-server` first and continue using a `redis://` URL in `config.toml`; for production, we recommend prioritizing Valkey 8+.

### Fedora

```bash
sudo dnf install -y \
  curl ca-certificates git openssl rsync skopeo nginx \
  postgresql-server postgresql \
  valkey

sudo postgresql-setup --initdb
sudo systemctl enable --now postgresql
sudo systemctl enable --now valkey
sudo systemctl enable --now nginx
```

If `postgresql-setup --initdb` indicates the database is already initialized, you can ignore the prompt and continue starting services.

### Arch Linux

```bash
sudo pacman -Syu --needed \
  curl git openssl rsync skopeo nginx \
  postgresql valkey

sudo -iu postgres initdb -D /var/lib/postgres/data
sudo systemctl enable --now postgresql
sudo systemctl enable --now valkey
sudo systemctl enable --now nginx
```

If PostgreSQL is already initialized, `initdb` will prompt that the directory is not empty. After confirming this is not a new machine, you can skip this step.

## Initializing PostgreSQL

Create an independent database and user for the platform. The password below must match `[database].password` in `/etc/ret2shell/config.toml` later.

```bash
sudo -iu postgres psql <<'SQL'
CREATE USER ret2shell WITH PASSWORD '<replace-with-random-postgres-password>';
CREATE DATABASE ret2shell OWNER ret2shell;
SQL
```

Check the connection:

```bash
psql 'postgresql://ret2shell:<replace-with-random-postgres-password>@127.0.0.1:5432/ret2shell?sslmode=disable' \
  -c 'select current_user, current_database();'
```

`r2s-server` automatically executes database migrations on startup. Before deployment, just ensure the database, user, and password are available. If the connection fails, check whether PostgreSQL is listening on `127.0.0.1:5432` and whether `pg_hba.conf` allows local TCP password authentication.

## Configuring Valkey

We recommend enabling local listening, password, and AOF persistence. Different distributions may have different configuration paths; first confirm the actual file:

```bash
ls /etc/valkey/valkey.conf /etc/redis/redis.conf 2>/dev/null
```

Write the following configuration into the corresponding configuration file:

```text
bind 127.0.0.1 ::1
protected-mode yes
requirepass <replace-with-random-valkey-password>
appendonly yes
```

Restart the service:

```bash
sudo systemctl restart valkey || sudo systemctl restart valkey-server || sudo systemctl restart redis-server
```

Check the connection:

```bash
valkey-cli -a '<replace-with-random-valkey-password>' ping \
  || redis-cli -a '<replace-with-random-valkey-password>' ping
```

The cache URL in `config.toml` later uses:

```text
redis://:<replace-with-random-valkey-password>@127.0.0.1:6379
```

## Optional Pure Bare-Metal Components

NATS, Docker Distribution registry, and VictoriaLogs are all Go programs. For pure bare-metal deployment, you can extract the binaries from the official Docker images into `/usr/local/bin` and run them with systemd. Docker is only used to extract files and does not need to remain on the production host; you can also extract on a build machine and distribute to the platform host via `scp`.

### Extracting Binaries

```bash
docker pull nats:2-alpine
cid="$(docker create nats:2-alpine)"
sudo docker cp "$cid:/nats-server" /usr/local/bin/nats-server
docker rm "$cid"

docker pull registry:3
cid="$(docker create registry:3)"
sudo docker cp "$cid:/bin/registry" /usr/local/bin/registry
docker rm "$cid"

docker pull victoriametrics/victoria-logs:v1.43.1
cid="$(docker create victoriametrics/victoria-logs:v1.43.1)"
sudo docker cp "$cid:/victoria-logs-prod" /usr/local/bin/victoria-logs
docker rm "$cid"

sudo chmod 0755 /usr/local/bin/nats-server /usr/local/bin/registry /usr/local/bin/victoria-logs
```

If a binary path changes for an image version, first inspect the image entrypoint:

```bash
docker image inspect nats:2-alpine --format '{{json .Config.Entrypoint}}'
docker image inspect registry:3 --format '{{json .Config.Entrypoint}}'
docker image inspect victoriametrics/victoria-logs:v1.43.1 --format '{{json .Config.Entrypoint}}'
```

### NATS JetStream

Create `/etc/ret2shell/nats.env`:

```bash
sudo tee /etc/ret2shell/nats.env >/dev/null <<'EOF'
NATS_TOKEN=<replace-with-random-nats-token>
EOF
sudo chown root:ret2shell /etc/ret2shell/nats.env
sudo chmod 0640 /etc/ret2shell/nats.env
```

Create `/etc/systemd/system/nats.service`:

```ini
[Unit]
Description=NATS JetStream for Ret2Shell
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=ret2shell
Group=ret2shell
EnvironmentFile=/etc/ret2shell/nats.env
ExecStart=/usr/local/bin/nats-server -js -sd /var/lib/ret2shell/nats --auth ${NATS_TOKEN}
Restart=on-failure
RestartSec=5s
NoNewPrivileges=true
PrivateTmp=true
ProtectHome=true
ProtectSystem=full
ReadWritePaths=/var/lib/ret2shell/nats

[Install]
WantedBy=multi-user.target
```

Start and check:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now nats
sudo systemctl status nats
```

### VictoriaLogs

Create `/etc/systemd/system/victoria-logs.service`:

```ini
[Unit]
Description=VictoriaLogs for Ret2Shell
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=ret2shell
Group=ret2shell
ExecStart=/usr/local/bin/victoria-logs --storageDataPath=/var/lib/ret2shell/victoria-logs --httpListenAddr=127.0.0.1:9428
Restart=on-failure
RestartSec=5s
NoNewPrivileges=true
PrivateTmp=true
ProtectHome=true
ProtectSystem=full
ReadWritePaths=/var/lib/ret2shell/victoria-logs

[Install]
WantedBy=multi-user.target
```

Start and check:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now victoria-logs
curl -fsS http://127.0.0.1:9428/
```

### Docker Distribution Registry

The local registry is used to store challenge images uploaded to the platform. Kubernetes nodes must be able to access the address filled in `[cluster.registry].external`.

Create `/etc/ret2shell/registry/config.yml`:

```yaml
version: 0.1
log:
  fields:
    service: ret2shell-registry
storage:
  delete:
    enabled: true
  filesystem:
    rootdirectory: /var/lib/ret2shell/registry
http:
  addr: 0.0.0.0:5000
```

Set permissions:

```bash
sudo chown root:ret2shell /etc/ret2shell/registry/config.yml
sudo chmod 0640 /etc/ret2shell/registry/config.yml
```

Create `/etc/systemd/system/ret2shell-registry.service`:

```ini
[Unit]
Description=Docker Distribution Registry for Ret2Shell
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=ret2shell
Group=ret2shell
ExecStart=/usr/local/bin/registry serve /etc/ret2shell/registry/config.yml
Restart=on-failure
RestartSec=5s
NoNewPrivileges=true
PrivateTmp=true
ProtectHome=true
ProtectSystem=full
ReadWritePaths=/var/lib/ret2shell/registry

[Install]
WantedBy=multi-user.target
```

Start and check:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now ret2shell-registry
curl -fsS http://127.0.0.1:5000/v2/
```

If the registry is exposed to Kubernetes nodes via HTTP, you need to configure insecure registry in k3s or the container runtime. For a k3s example, see the registry pull address explanation in [Docker Compose Deployment](/en-us/ret2shell/devops/1-deployments/3-manual-docker#configuring-registry-pull-address). In public network environments, we recommend configuring TLS for the registry or only allowing internal network access, and restricting sources with a firewall.

## Installing r2s-server

We recommend placing `r2s-server` in `/usr/local/bin`. You can download a prebuilt binary directly from a release (since `3.12.0` it is named `r2s-server-<version>-<target>` with a same-named `.sha256`, published for `x86_64-unknown-linux-musl`, `aarch64-unknown-linux-musl`, `aarch64-apple-darwin` and `x86_64-pc-windows-msvc`):

```bash
R2S_VERSION="<release-version>"
R2S_TARGET="x86_64-unknown-linux-musl"

curl -fLO "https://github.com/ret2shell/ret2shell/releases/download/${R2S_VERSION}/r2s-server-${R2S_VERSION}-${R2S_TARGET}"
curl -fLO "https://github.com/ret2shell/ret2shell/releases/download/${R2S_VERSION}/r2s-server-${R2S_VERSION}-${R2S_TARGET}.sha256"

test "$(awk '{print $1}' "r2s-server-${R2S_VERSION}-${R2S_TARGET}.sha256")" = "$(sha256sum "r2s-server-${R2S_VERSION}-${R2S_TARGET}" | awk '{print $1}')"

sudo install -m 0755 "r2s-server-${R2S_VERSION}-${R2S_TARGET}" /usr/local/bin/r2s-server
```

When building from source, execute on the build machine:

```bash
git clone https://github.com/ret2shell/ret2shell.git
cd ret2shell
git checkout <release-version>

rustup target add x86_64-unknown-linux-musl
cargo build --locked --release --bin r2s-server --target x86_64-unknown-linux-musl

sudo install -m 0755 target/x86_64-unknown-linux-musl/release/r2s-server /usr/local/bin/r2s-server
```

The build machine needs Rust 1.94+, Node.js, Corepack, and pnpm. When the production host only needs to receive build artifacts, you can complete the above steps on the build machine, then copy `r2s-server` and the front-end `dist` directory to the production host.

Front-end static files can be served by the platform's built-in static service. Build and install the front end:

```bash
cd ret2shell/web
corepack enable
pnpm install --frozen-lockfile
pnpm build

sudo rsync -a --delete dist/ /usr/local/share/ret2shell/web/
```

If you prefer not to build the front end locally, use the `web-dist-<version>.tgz` shipped with a release (available since `3.12.0`, with a same-named `.sha256`):

```bash
R2S_VERSION="<release-version>"

curl -fLO "https://github.com/ret2shell/ret2shell/releases/download/${R2S_VERSION}/web-dist-${R2S_VERSION}.tgz"
sudo mkdir -p /usr/local/share/ret2shell/web
sudo tar -xzf "web-dist-${R2S_VERSION}.tgz" -C /usr/local/share/ret2shell/web
```

The platform needs a Git identity to maintain challenge repositories:

```bash
sudo -u ret2shell git config --global user.email platform@ret.sh.cn
sudo -u ret2shell git config --global user.name Ret2Shell
```

## Configuring the Platform

Create the sensitive word file; it can be empty initially:

```bash
sudo touch /etc/ret2shell/sensitive_word_list.txt
sudo chown root:ret2shell /etc/ret2shell/sensitive_word_list.txt
sudo chmod 0640 /etc/ret2shell/sensitive_word_list.txt
```

Place the external Kubernetes kubeconfig at `/etc/ret2shell/kubeconfig.yaml`:

```bash
sudo install -m 0640 -o root -g ret2shell kubeconfig.yaml /etc/ret2shell/kubeconfig.yaml
```

For kubeconfig generation and RBAC, refer to the kubeconfig injection explanation in [Docker Compose Deployment](/en-us/ret2shell/devops/1-deployments/3-manual-docker#injecting-external-kubernetes-kubeconfig). For cluster installation and node planning, return to [Environment Preparation](/en-us/ret2shell/devops/1-deployments/0-environment).

Create `/etc/ret2shell/config.toml`:

```toml
[auditor]
sensitive_word_list = '/etc/ret2shell/sensitive_word_list.txt'

[auth]
buffer_time = 21600
expires_time = 86400
signing_key = '<replace-with-random-signing-key>'

[bucket]
path = '/var/lib/ret2shell/bucket'

[cache]
url = 'redis://:<replace-with-valkey-password>@127.0.0.1:6379'

[captcha]
enabled = true
difficulty = 4
validator = 'pow'

[cluster]
enabled = true
auto_infer = false
try_default = false
kube_config_path = '/etc/ret2shell/kubeconfig.yaml'
node_selector = 'challenge'
enable_capture = true
capture_directory = '/var/lib/ret2shell/captures'

[cluster.registry]
enabled = true
server = '127.0.0.1:5000'
external = 'registry.internal.example.com:5000'
insecure = true

[database]
host = '127.0.0.1'
port = 5432
ssl_mode = 'disable'
user = 'ret2shell'
password = '<replace-with-postgres-password>'
db = 'ret2shell'

[email]
enabled = false
host = 'smtp.example.com'
password = ''
port = 587
sender = 'Ret2Shell'
tls = 'starttls'
username = ''

[logging]
compress = true
directory = '/var/log/ret2shell'
files_kept = 3
level = 'info,tower_http=info,sqlx=warn'
victoria = 'http://127.0.0.1:9428'

[media]
anti_theft = true
limit = 100
path = '/var/lib/ret2shell/media'

[queue]
host = '127.0.0.1'
port = 4222
token = '<replace-with-nats-token>'

[server]
host = '127.0.0.1'
port = 8080
api_base_path = '/api'
cors_origins = 'https://ctf.example.com'
external_domain = 'ctf.example.com'
external_https = true

[server.rate_limit]
burst_limit = 32
burst_restore_rate = 500

[server.frontend]
serve_type = 'static'
path = '/usr/local/share/ret2shell/web'
```

Set permissions:

```bash
sudo chown root:ret2shell /etc/ret2shell/config.toml
sudo chmod 0640 /etc/ret2shell/config.toml
```

If you do not use dynamic challenge containers, change `[cluster].enabled` to `false` and remove or disable `[cluster.registry]`. If you do not use VictoriaLogs, remove `[logging].victoria`; the centralized log query function will be unavailable, but the platform will still write to `/var/log/ret2shell`.

## Configuring systemd

Create `/etc/systemd/system/ret2shell.service`:

```ini
[Unit]
Description=Ret2Shell Platform
After=network-online.target postgresql.service nats.service valkey.service valkey-server.service redis-server.service
Wants=network-online.target
Requires=postgresql.service nats.service

[Service]
Type=simple
User=ret2shell
Group=ret2shell
WorkingDirectory=/var/lib/ret2shell
Environment=HOME=/var/lib/ret2shell
Environment=RUST_BACKTRACE=1
ExecStart=/usr/local/bin/r2s-server up
Restart=on-failure
RestartSec=5s
NoNewPrivileges=true
PrivateTmp=true
ProtectHome=true
ProtectSystem=full
ReadWritePaths=/var/lib/ret2shell /var/log/ret2shell

[Install]
WantedBy=multi-user.target
```

If your Valkey or PostgreSQL service names differ, you can view and adjust `After=` and `Requires=` with:

```bash
systemctl list-unit-files 'postgresql*' 'valkey*' 'redis*'
```

Start the platform:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now ret2shell
sudo systemctl status ret2shell
```

View logs:

```bash
journalctl -u ret2shell -f
tail -f /var/log/ret2shell/*.log
```

## Configuring the Nginx Entry

This example uses Nginx to handle 80/443 and real client addresses; the platform only listens on `127.0.0.1:8080`. Create `/etc/nginx/conf.d/ret2shell.conf`:

```nginx
server {
    listen 80;
    server_name ctf.example.com;
    client_max_body_size 1024m;

    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_read_timeout 3600s;
    proxy_send_timeout 3600s;

    location / {
        proxy_pass http://127.0.0.1:8080;
    }
}
```

Check and reload:

```bash
sudo nginx -t
sudo systemctl reload nginx
```

Production environments should configure HTTPS, and keep `external_https` and `cors_origins` in `config.toml` consistent with the actual access address.

## Checking Services

Check local dependencies:

```bash
systemctl status postgresql
systemctl status valkey || systemctl status valkey-server || systemctl status redis-server
systemctl status nats
systemctl status victoria-logs
systemctl status ret2shell-registry
systemctl status ret2shell
```

Check platform health:

```bash
curl -fsS http://127.0.0.1:8080/api/ping
curl -fsS http://ctf.example.com/api/ping
```

Check the Kubernetes kubeconfig:

```bash
KUBECONFIG=/etc/ret2shell/kubeconfig.yaml kubectl get nodes -o wide
KUBECONFIG=/etc/ret2shell/kubeconfig.yaml kubectl -n ret2shell-challenge get pods,svc
```

Check the registry:

```bash
curl -fsS http://127.0.0.1:5000/v2/
curl -fsS http://registry.internal.example.com:5000/v2/
```

The second command should also succeed from Kubernetes nodes. Otherwise, after challenge images are uploaded to the registry, challenge pods still cannot pull them.

## Backup and Upgrade

At least back up the following:

| Content                            | Recommended Method                                                    |
| ---------------------------------- | --------------------------------------------------------------------- |
| PostgreSQL                         | Use `pg_dump` or physical backup.                                     |
| `/etc/ret2shell`                   | Include in configuration backup; note key and kubeconfig permissions. |
| `/var/lib/ret2shell/bucket`        | Challenge repository, attachments, and checker.                       |
| `/var/lib/ret2shell/media`         | User-uploaded media.                                                  |
| `/var/lib/ret2shell/captures`      | Optional, challenge interaction capture data.                         |
| `/var/lib/ret2shell/registry`      | Back up when using local registry.                                    |
| `/var/lib/ret2shell/nats`          | Back up when using local NATS JetStream.                              |
| `/var/lib/ret2shell/victoria-logs` | Back up when centralized logs need to be retained.                    |

Database backup example:

```bash
sudo install -d -m 0750 -o ret2shell -g ret2shell /var/lib/ret2shell/backups
sudo -iu postgres pg_dump ret2shell > "/var/lib/ret2shell/backups/ret2shell.$(date +%F).sql"
```

When upgrading the platform:

1. Back up PostgreSQL, `/etc/ret2shell`, and important directories under `/var/lib/ret2shell`.
2. Stop the platform service: `sudo systemctl stop ret2shell`.
3. Replace `/usr/local/bin/r2s-server` and `/usr/local/share/ret2shell/web`.
4. Check whether `config.toml` needs new fields.
5. Start the platform: `sudo systemctl start ret2shell`.
6. Observe logs, confirm database migration completes, and `/api/ping` returns normally.

Do not upgrade PostgreSQL, Valkey, NATS, registry, or VictoriaLogs across major versions without a backup. Base component upgrade failures are usually harder to recover than platform binary rollbacks.
