---
title: Docker Compose Deployment
date: 2026-01-28T19:20:46+08:00
versions: ["3.8+"]
keywords: ["ret2shell", "deployments", "docker", "compose", "kubernetes"]
license: R2SPL
licenseLink: /en-us/ret2shell/license
---

This page describes using Docker Compose to deploy Ret2Shell platform services, PostgreSQL, Valkey, NATS, registry, VictoriaLogs, and the entry gateway, while using an external Kubernetes control plane for dynamic challenge containers.

> [!IMPORTANT] Recommended for beginners
>
> Docker Compose deployment can be used in production, especially for competitions or practice fields where the platform node and challenge Kubernetes cluster are separated. Its main limitation is that platform services and base components are not inside Kubernetes, so you cannot use Kubernetes for unified scheduling, rolling releases, node affinity, PodDisruptionBudget, PVC scheduling, and multi-node failure migration of these components.
> Kubernetes is only responsible for scheduling challenge pods; if you want platform, database, cache, queue, logs, and challenge containers all planned by Kubernetes, use [In-Cluster Deployment](/en-us/ret2shell/devops/1-deployments/1-manual-cluster).

> [!SUCCESS]
> This method also supports deployment via Podman and Podman Compose, and can even be said to be more recommended. Podman does not depend on host root privileges and can run and manage purely with user privileges, potentially offering better security than Docker in some scenarios.

## Deployment Structure

The recommended structure is as follows:

| Component      | Deployment Location               | Notes                                                                                                                    |
| -------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `platform`     | Docker Compose                    | Ret2Shell platform service, reads `/etc/ret2shell/config.toml`, and accesses external Kubernetes via mounted kubeconfig. |
| PostgreSQL     | Docker Compose                    | Platform primary database, persisted with Compose volume.                                                                |
| Valkey         | Docker Compose                    | Sessions, tokens, cache, and rate limiting state.                                                                        |
| NATS JetStream | Docker Compose                    | Background tasks and event queue.                                                                                        |
| VictoriaLogs   | Docker Compose                    | Optional but recommended, used for centralized log retrieval.                                                            |
| registry       | Docker Compose                    | Optional controlled challenge image registry. Kubernetes nodes must be able to access its external address.              |
| gateway        | Docker Compose / external gateway | Exposes Web, API, and WebSocket. TLS can be handled here or by an external load balancer.                                |
| Kubernetes     | External cluster                  | Only runs dynamic challenge Pods and Services under the `ret2shell-challenge` namespace.                                 |

This structure keeps platform data on a stable Compose host and challenge compute in a Kubernetes cluster. The platform host needs access to the Kubernetes API; Kubernetes nodes need access to the challenge image registry.

## Preparing Directories

The following example places deployment files in `/opt/ret2shell`. If you use another path, adjust the paths in subsequent commands accordingly.

```bash
sudo mkdir -p /opt/ret2shell/config /opt/ret2shell/nginx
sudo chown -R "$USER:$USER" /opt/ret2shell
cd /opt/ret2shell
```

Use `uuidgen` to generate several random uuidv4s, and use the generated UUIDs for `signing_key` in `config.toml`, and `POSTGRES_PASSWORD`, `VALKEY_PASSWORD`, and `NATS_TOKEN` in `.env`. Do not continue using example passwords.

Create `.env`:

```dotenv
R2S_VERSION=<release-version>

POSTGRES_PASSWORD=<replace-with-random-postgres-password>
VALKEY_PASSWORD=<replace-with-random-valkey-password>
NATS_TOKEN=<replace-with-random-nats-token>

REGISTRY_BIND=10.0.0.10
```

`R2S_VERSION` should be replaced with the actual release version being deployed. `REGISTRY_BIND` is the internal network address on the platform host that allows Kubernetes nodes to access the registry; if you do not use the built-in registry, you can remove the registry service and `[cluster.registry]` configuration.

## Recommended Compose Configuration

Create `docker-compose.yml`:

```yaml
name: ret2shell

services:
  database:
    image: postgres:18-alpine
    restart: unless-stopped
    environment:
      POSTGRES_DB: ret2shell
      POSTGRES_USER: ret2shell
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes:
      - database:/var/lib/postgresql/data

  cache:
    image: valkey/valkey:8-alpine
    restart: unless-stopped
    command:
      - valkey-server
      - --appendonly
      - "yes"
      - --requirepass
      - ${VALKEY_PASSWORD}
    volumes:
      - cache:/data

  message_queue:
    image: nats:2-alpine
    restart: unless-stopped
    command:
      - -js
      - -sd
      - /data
      - --auth
      - ${NATS_TOKEN}
    volumes:
      - message_queue:/data

  vlogs:
    image: victoriametrics/victoria-logs:v1.43.1
    restart: unless-stopped
    command:
      - --storageDataPath=/vlogs
    volumes:
      - vlogs:/vlogs

  registry:
    image: registry:3
    restart: unless-stopped
    environment:
      REGISTRY_STORAGE_DELETE_ENABLED: "true"
      REGISTRY_STORAGE_FILESYSTEM_ROOTDIRECTORY: /var/lib/registry
    command:
      - serve
      - /etc/docker/registry/config.yml
    volumes:
      - registry:/var/lib/registry
    ports:
      - "${REGISTRY_BIND}:5000:5000"

  platform:
    image: ghcr.io/ret2shell/ret2shell:${R2S_VERSION}
    restart: unless-stopped
    depends_on:
      - database
      - cache
      - message_queue
      - vlogs
      - registry
    volumes:
      - platform:/var/lib/ret2shell
      - platform_cache:/var/cache/ret2shell
      - platform_log:/var/log/ret2shell
      - ./config/config.toml:/etc/ret2shell/config.toml:ro
      - ./config/sensitive_word_list.txt:/etc/ret2shell/sensitive_word_list.txt:ro
      - ./config/kubeconfig.yaml:/etc/ret2shell/kubeconfig.yaml:ro
    expose:
      - "8080"

  gateway:
    image: nginx:alpine
    restart: unless-stopped
    depends_on:
      - platform
    volumes:
      - ./nginx/nginx.conf:/etc/nginx/nginx.conf:ro
    ports:
      - "80:80"

volumes:
  database:
  cache:
  message_queue:
  vlogs:
  registry:
  platform:
  platform_cache:
  platform_log:
```

This configuration only exposes the gateway's port 80 and the registry's internal port 5000 to the host. PostgreSQL, Valkey, NATS, and VictoriaLogs remain inside the Compose network. In production, restrict port `5000` in the host firewall or cloud security group to only allow Kubernetes nodes.

Create `nginx/nginx.conf`:

```nginx
user nginx;
worker_processes auto;

events {
    worker_connections 1024;
}

http {
    include /etc/nginx/mime.types;
    default_type application/octet-stream;

    map $http_upgrade $connection_upgrade {
        default upgrade;
        "" close;
    }

    server {
        listen 80 default_server;
        client_max_body_size 1024m;

        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $connection_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 3600s;
        proxy_send_timeout 3600s;

        location / {
            proxy_pass http://platform:8080;
        }
    }
}
```

The example lets Nginx reverse proxy all paths, with the front-end static files served by the built-in static file service in the platform image. For higher static file throughput, you can mount the front-end build artifacts separately to Nginx and only proxy `/api`, WebSocket, and registry management interfaces to the platform.

Production environments usually also need TLS. You can place a cloud load balancer, Caddy, host Nginx, or extend the above Nginx configuration to listen on 443 in front of the `gateway`. After enabling HTTPS, `external_https` in `config.toml` must be set to `true`.

## Configuring the Platform

Create `config/sensitive_word_list.txt`; you can start with an empty file:

```bash
touch config/sensitive_word_list.txt
```

Create `config/config.toml`. Below is a production configuration starting point matching the above Compose:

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
url = 'redis://:<replace-with-valkey-password>@cache:6379'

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
capture_directory = '/var/cache/ret2shell/captures'

[cluster.registry]
enabled = true
server = 'registry:5000'
external = 'registry.internal.example.com:5000'
insecure = true

[database]
host = 'database'
port = 5432
ssl_mode = 'disable'
user = 'ret2shell'
password = '<replace-with-postgres-password>'
db = 'ret2shell'

# email section is recommended to be configured from the web UI after platform deployment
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
victoria = 'http://vlogs:9428'

[media]
anti_theft = true
limit = 100
path = '/var/lib/ret2shell/media'

[queue]
host = 'message_queue'
port = 4222
token = '<replace-with-nats-token>'

[server]
host = '0.0.0.0'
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
path = '/var/www/html'
```

`.env` variables are only applied to each service component through docker-compose, so you also need to fill them into config.toml for the platform to use. Example passwords, tokens, domains, and registry addresses should all be written as final values. After modifying the configuration file, restart the `platform` service:

```bash
docker compose restart platform
```

### Configuration Item Explanation

| Config Section        | Notes                                                                                                                                                                                                                                                                                                              |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `[auditor]`           | Sensitive word file path, used for content auditing such as team names. In Compose, it should point to `/etc/ret2shell/sensitive_word_list.txt`.                                                                                                                                                                   |
| `[auth]`              | Login token configuration. `signing_key` must be replaced with a strong random key; if leaked, all users need to log in again.                                                                                                                                                                                     |
| `[bucket]`            | Persistent directory for challenge repository, attachments, checker, environment config, etc. In Compose, it is placed in the `platform` volume.                                                                                                                                                                   |
| `[cache]`             | Valkey / Redis connection address. The above Compose enables Valkey password, so the URL uses `redis://:<password>@cache:6379`.                                                                                                                                                                                    |
| `[captcha]`           | Captcha strategy for registration, login, etc. Default `pow` does not depend on third-party services.                                                                                                                                                                                                              |
| `[cluster]`           | Dynamic challenge container control configuration. In Compose scenarios, turn off `auto_infer` and `try_default`, and use `kube_config_path` to point to the kubeconfig mounted into the container. `node_selector = 'challenge'` makes challenge pods select nodes with the `ret.sh.cn/workload=challenge` label. |
| `[cluster.registry]`  | Controlled challenge image registry. `server` is the internal Compose address used by the platform container to push images; `external` is the address used by Kubernetes nodes to pull images. The two are often different.                                                                                       |
| `[database]`          | PostgreSQL connection configuration. Must be consistent with the database username, password, and database name in Compose.                                                                                                                                                                                        |
| `[email]`             | SMTP email configuration. Keep `enabled = false` when email is not enabled.                                                                                                                                                                                                                                        |
| `[logging]`           | Local logs and VictoriaLogs configuration. `victoria` points to the internal `vlogs` service for the background log query function to have a centralized log source.                                                                                                                                               |
| `[media]`             | User-uploaded media file configuration. `path` should be inside a persistent volume.                                                                                                                                                                                                                               |
| `[queue]`             | NATS JetStream connection configuration. The above Compose uses token authentication, so fill in the same token here.                                                                                                                                                                                              |
| `[server]`            | Platform listening address, external domain, HTTPS status, and CORS. `external_domain` must be the actual platform domain accessed by users; set `external_https = true` when there is a TLS entry.                                                                                                                |
| `[server.rate_limit]` | API rate limiting parameters. Defaults are suitable for starting; adjust for formal competitions based on traffic.                                                                                                                                                                                                 |
| `[server.frontend]`   | Platform built-in static file service. Keep `/var/www/html` when using the above Nginx proxy for all paths.                                                                                                                                                                                                        |

The configuration file is read when the platform starts and will not automatically hot-reload during operation. Some site names, footers, and challenge runtime configurations can be overridden in the admin panel; basic connection information, paths, keys, and kubeconfig should still be modified through DevOps processes and the service restarted.

## Injecting External Kubernetes kubeconfig

If the platform does not use Kubernetes and dynamic container capabilities, the following process can be ignored. You can install Docker and a Kubernetes cluster on the same server; for quick k8s/k3s installation settings, refer to [Environment Preparation](/en-us/ret2shell/devops/1-deployments/0-environment).

The platform container is not inside the Kubernetes cluster and cannot use the in-cluster ServiceAccount for auto-discovery. We recommend creating a dedicated ServiceAccount in the external Kubernetes cluster, then mounting the kubeconfig as a read-only file to `/etc/ret2shell/kubeconfig.yaml`.

### Preparing the Kubernetes API Address

The platform host must be able to access the Kubernetes API, for example:

```bash
curl -k https://k8s-api.example.com:6443/version
```

If using k3s and the `server` in kubeconfig is still `https://127.0.0.1:6443`, you need to change it to a control plane address accessible by the platform container. In production, we recommend adding a fixed API domain or internal IP as a TLS SAN when installing k3s:

```bash
curl -sfL https://get.k3s.io | INSTALL_K3S_EXEC="server --tls-san k8s-api.example.com" sh -
```

Already-installed clusters can also export kubeconfig and manually change `clusters[].cluster.server` to an accessible address, but the certificate must trust that address, otherwise the platform's connection to the Kubernetes API will fail.

### Creating the Control Account

Execute on the Kubernetes control plane:

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: ret2shell-challenge
---
apiVersion: v1
kind: ServiceAccount
metadata:
  name: ret2shell-controller
  namespace: ret2shell-challenge
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: ret2shell-controller-read
rules:
  - apiGroups: [""]
    resources: ["namespaces", "nodes", "configmaps"]
    verbs: ["get", "list", "watch"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: ret2shell-controller
  namespace: ret2shell-challenge
rules:
  - apiGroups: [""]
    resources: ["pods", "pods/log", "pods/portforward", "services"]
    verbs: ["get", "list", "watch", "create", "update", "patch", "delete"]
  - apiGroups: ["networking.k8s.io"]
    resources: ["networkpolicies"]
    verbs: ["get", "list", "watch", "create", "update", "patch", "delete"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRoleBinding
metadata:
  name: ret2shell-controller
subjects:
  - kind: ServiceAccount
    name: ret2shell-controller
    namespace: ret2shell-challenge
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: ret2shell-controller-read
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: ret2shell-controller
  namespace: ret2shell-challenge
subjects:
  - kind: ServiceAccount
    name: ret2shell-controller
    namespace: ret2shell-challenge
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: Role
  name: ret2shell-controller
```

Save as `ret2shell-controller.yaml` and apply:

```bash
kubectl apply -f ret2shell-controller.yaml
kubectl label node worker-1 ret.sh.cn/workload=challenge
kubectl label node worker-2 ret.sh.cn/workload=challenge
```

When `node_selector = 'challenge'`, the platform-created challenge pods will only be scheduled to these nodes. Different competitions can also set node selectors separately in the admin panel.

### Generating kubeconfig

Generate `config/kubeconfig.yaml` on a machine that can access Kubernetes:

```bash
cd /opt/ret2shell

TOKEN="$(kubectl -n ret2shell-challenge create token ret2shell-controller --duration=8760h)"
SERVER="$(kubectl config view --raw --minify -o jsonpath='{.clusters[0].cluster.server}')"
CA_DATA="$(kubectl config view --raw --minify -o jsonpath='{.clusters[0].cluster.certificate-authority-data}')"

cat > config/kubeconfig.yaml <<EOF
apiVersion: v1
kind: Config
clusters:
  - name: ret2shell
    cluster:
      server: ${SERVER}
      certificate-authority-data: ${CA_DATA}
users:
  - name: ret2shell-controller
    user:
      token: ${TOKEN}
contexts:
  - name: ret2shell
    context:
      cluster: ret2shell
      user: ret2shell-controller
current-context: ret2shell
EOF

chmod 600 config/kubeconfig.yaml
```

If the generated `SERVER` is not an address accessible by the platform container, edit `config/kubeconfig.yaml` before starting the platform. Tokens have an expiration; before expiry, regenerate the kubeconfig and restart `platform`.

### Configuring Registry Pull Address

When enabling the Compose built-in registry, Kubernetes nodes will pull images from `[cluster.registry].external`. This address must be reachable from every Kubernetes node.

If using k3s and the registry is exposed via internal HTTP, you can configure each node with:

```yaml
mirrors:
  "registry.internal.example.com:5000":
    endpoint:
      - "http://registry.internal.example.com:5000"
```

Save as `/etc/rancher/k3s/registries.yaml` and restart k3s:

```bash
sudo systemctl restart k3s
```

If the registry uses formal TLS and a trusted certificate, you can set `[cluster.registry].insecure` to `false` and let `external` point to the HTTPS registry domain. Whether or not TLS is used, restrict registry access to only the platform host and Kubernetes nodes via firewall.

## Startup and Checks

Start services:

```bash
cd /opt/ret2shell
docker compose pull
docker compose up -d
docker compose ps
```

Check the platform:

```bash
docker compose logs -f platform
curl -fsS http://127.0.0.1/api/ping
```

When checking Kubernetes connection, first use the same kubeconfig on the host:

```bash
KUBECONFIG=/opt/ret2shell/config/kubeconfig.yaml kubectl get nodes -o wide
KUBECONFIG=/opt/ret2shell/config/kubeconfig.yaml kubectl -n ret2shell-challenge get pods,svc
```

After the platform starts, it will confirm the `ret2shell-challenge` namespace and default network policy. If logs show kubeconfig, certificate, permission, or API connection errors, prioritize checking `server` in `config/kubeconfig.yaml`, token expiration, RBAC, and network connectivity from the platform host to the Kubernetes API.

## Backup and Upgrade

Production environments should at least back up PostgreSQL, the `platform` volume, registry volume, and deployment configuration directory.

Database backup:

```bash
mkdir -p backups
docker compose exec -T database pg_dump -U ret2shell ret2shell > "backups/ret2shell.$(date +%F).sql"
```

When upgrading the platform, first back up the database and configuration, then modify `R2S_VERSION` in `.env`:

```bash
docker compose pull platform
docker compose up -d platform gateway
docker compose logs -f platform
```

If also upgrading PostgreSQL, Valkey, NATS, registry, or VictoriaLogs in Compose, first read the corresponding component upgrade notes and confirm volume data format compatibility. Do not directly upgrade the database across major versions without a backup.
