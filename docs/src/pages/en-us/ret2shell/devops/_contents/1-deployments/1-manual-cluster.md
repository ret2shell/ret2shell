---
title: In-Cluster Deployment
date: 2026-01-28T19:20:46+08:00
versions: ["3.8+"]
keywords: ["ret2shell", "deployments", "kubernetes"]
license: R2SPL
licenseLink: /en-us/ret2shell/license
---

> [!TIP] Recommended for beginners
>
> If this is your first time deploying Ret2Shell, we recommend starting with the [Docker Compose Deployment](/en-us/ret2shell/devops/1-deployments/3-manual-docker). The Compose method can be used in production and has a more direct configuration path. When you need platform services, base components, and challenge containers all scheduled by Kubernetes, use this in-cluster deployment method.

This page describes the process for deploying Ret2Shell, platform base components, and challenge containers uniformly inside a Kubernetes cluster. This mode is suitable for single-server single-node competitions and multi-node clusters with stable Kubernetes operations.

> [!IMPORTANT] Using ret2boot
>
> For new single-server production environments, consider using [ret2boot](/en-us/ret2shell/devops/1-deployments/4-ret2boot). ret2boot completes system pre-checks, Kubernetes, Helm, gateway, and platform deployment through an interactive flow. This page is suitable for manually maintaining Helm values, connecting to an existing Kubernetes cluster, or planning multi-node scheduling.
> However, note that this tool may have issues in poor network environments or where communication with GitHub and Docker registries is problematic. If you are not familiar with system operations and do not know how to clean up after a network error interrupts the installation, we still recommend using the manual deployment procedures.

In-cluster deployment creates two fixed namespaces:

| Namespace             | Purpose                                                                       |
| --------------------- | ----------------------------------------------------------------------------- |
| `ret2shell-platform`  | Runs platform services, PostgreSQL, Valkey, NATS, registry, and VictoriaLogs. |
| `ret2shell-challenge` | Runs dynamically created challenge pods and corresponding Services.           |

Platform workloads run as a single-replica StatefulSet. Please keep the platform replica count at `1`, and ensure the stability of this node through node labels, persistent volumes, and backup strategies.

## Installing Helm

Helm is the package manager for Kubernetes. Ret2Shell uses a Helm Chart to describe the platform StatefulSet, Service, Ingress, RBAC, ConfigMap, Secret, PVC, and base components. During installation and upgrades, Helm compares the current release with the new Chart/values and applies the differences to the cluster.

Helm 3 provides an official installation script. In a normal Linux environment, you can run the following command directly:

```bash
curl -fsSL https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash
```

If you need to review the script, use binary packages, or use the system package manager, refer to [Helm 3 Installing Helm](https://v3.helm.sh/docs/v3/intro/install/). After installation, check the version and Kubernetes connection:

```bash
helm version
kubectl cluster-info
kubectl get nodes -o wide
```

## Preparing Disk Space

Before formal deployment, complete the resource estimation in [Environment Preparation](/en-us/ret2shell/devops/1-deployments/0-environment#server-architecture). The platform itself and base components have low load; the main resource pressure comes from challenge pods. In-cluster deployment also requires persistent storage for platform data, databases, caches, queues, image registries, and log components.

Platform data for a single competition can usually be kept within `20 GiB`. For a single event, `100 GiB` of disk usually covers the OS, platform PVCs, image cache, logs, and a small amount of backups. At this tier, we recommend allocating about `70Gi` to platform PVCs, leaving the remaining space for the OS, k3s, container runtime, and image cache. When maintaining the platform as a long-term practice field, disk capacity should start from `1 TiB`. The upstream Chart default PVC capacity is biased toward long-term maintenance; for a single event, override in `values.production.yaml` according to the table below.

| Component      | 100 GiB single-event tier | 1 TiB long-term tier | Contents                                                                                               | Planning Notes                                                                                 |
| -------------- | ------------------------: | -------------------: | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| `platform`     |                     32 Gi |               450 Gi | Bucket repository, attachments, media files, challenge environment capture files, platform local logs. | Related to number of challenges, attachment size, and player interaction capture volume.       |
| `postgresql`   |                     10 Gi |               150 Gi | Platform primary database.                                                                             | Related to users, teams, submissions, chat, audit records, and configuration data.             |
| `valkey`       |                      1 Gi |                20 Gi | Session cache, tokens, rate limiting, and temporary state.                                             | In replication mode, each Valkey Pod requests a PVC of the same size.                          |
| `nats`         |                      1 Gi |                20 Gi | JetStream message persistence.                                                                         | In multi-replica mode, each NATS Pod requests a PVC of the same size.                          |
| `registry`     |                     25 Gi |               350 Gi | Challenge image layers and manifests.                                                                  | Required when using the built-in registry. Prioritize scaling this when there are many images. |
| `victoriaLogs` |                      1 Gi |                10 Gi | Platform centralized logs.                                                                             | Increase capacity for longer log retention, or connect to an external log system.              |

For a single event, the recommended total PVC size is `70Gi`; for long-term practice, the total is about `1TiB`. When using external PostgreSQL, Valkey, NATS, registry, or VictoriaLogs, subtract the corresponding component from the total. registry and VictoriaLogs support `disabled` mode; PostgreSQL, Valkey, and NATS are required for platform operation and should use built-in or external services.

K3s provides the `local-path` StorageClass by default. Single-node deployments can use it as a starting point:

```bash
kubectl get storageclass
```

Production environments should use SSD-backed PVCs and reserve extra space for container runtime image cache, challenge image pulls, challenge pod temporary storage, and database backups. In multi-node clusters, platform and built-in base components should be bound to stable nodes, and challenge containers should be scheduled to challenge nodes.

Example node labels:

```bash
kubectl label node platform-node ret.sh.cn/workload=platform
kubectl label node worker-1 ret.sh.cn/workload=challenge
kubectl label node worker-2 ret.sh.cn/workload=challenge
```

## Pulling the Helm Chart

We recommend pulling the packaged Helm Chart from the GitHub Release. The following commands read the latest release, download the Chart and checksum, and export the default values as a configuration starting point:

```bash
sudo apt install -y jq

mkdir -p ~/ret2shell-deploy
cd ~/ret2shell-deploy

R2S_VERSION="$(curl -fsSL https://api.github.com/repos/ret2shell/ret2shell/releases/latest | jq -r '.tag_name')"

curl -fLO "https://github.com/ret2shell/ret2shell/releases/download/${R2S_VERSION}/helm-chart-${R2S_VERSION}.tgz"
curl -fLO "https://github.com/ret2shell/ret2shell/releases/download/${R2S_VERSION}/helm-chart-${R2S_VERSION}.tgz.sha256"

EXPECTED_SHA256="$(awk '{print $1}' "helm-chart-${R2S_VERSION}.tgz.sha256")"
ACTUAL_SHA256="$(sha256sum "helm-chart-${R2S_VERSION}.tgz" | awk '{print $1}')"
test "$EXPECTED_SHA256" = "$ACTUAL_SHA256"

helm show values "./helm-chart-${R2S_VERSION}.tgz" > values.upstream.yaml
cp values.upstream.yaml values.production.yaml
```

`values.upstream.yaml` retains upstream defaults; `values.production.yaml` records the actual configuration for the current environment. During subsequent upgrades, continue to maintain `values.production.yaml` and do not modify `values.upstream.yaml` directly.

> [!NOTE]
>
> Since `3.12.0` the chart package in a release is named `helm-chart-<version>.tgz` (older releases used `ret2shell-<version>.tgz`); the same releases also ship `web-dist-<version>.tgz` static assets and `r2s-server-<version>-<target>` prebuilt binaries. Adjust any upgrade scripts that still reference the old file names.

## Creating Local Static PVs

K3s provides the `local-path` StorageClass by default. Test environments can use `local-path` directly; production single-node deployments should create static Local PVs. Static Local PVs bind platform, database, cache, queue, registry, and logs to fixed host directories, using the `Retain` reclaim policy to preserve data.

When using cloud vendor block storage, Longhorn, Rook Ceph, NFS CSI, or other dynamic storage, you can skip this section and fill in the corresponding StorageClass directly in `values.production.yaml`.

Pull the local PV template from the current release:

```bash
cd ~/ret2shell-deploy

curl -fL "https://raw.githubusercontent.com/ret2shell/ret2shell/${R2S_VERSION}/deploy/k8s/storage-local.yaml" \
  -o storage-local.yaml
```

The Local PVs in the template bind to nodes via `nodeAffinity`. First check the actual node name, then replace the default node name in the template. In multi-node clusters, choose stable nodes that run the platform and built-in base components:

```bash
kubectl get nodes -o wide

NODE_NAME="$(kubectl get nodes -o jsonpath='{.items[0].metadata.name}')"
sed -i "s/ret2shell-node-master/${NODE_NAME}/g" storage-local.yaml
```

Adjust `spec.capacity.storage` for each PV in `storage-local.yaml` according to the disk plan above. For the 100 GiB single-event tier, use the capacities below; for long-term practice, use the 1 TiB tier:

| Component     | PV Name                          | StorageClass                 | Host Directory                                | Single-event tier | Long-term tier |
| ------------- | -------------------------------- | ---------------------------- | --------------------------------------------- | ----------------: | -------------: |
| Platform data | `ret2shell-storage-platform-pv1` | `ret2shell-storage-platform` | `/srv/ret2shell/backend/storage/platform-pv1` |             32 Gi |         450 Gi |
| PostgreSQL    | `ret2shell-storage-database-pv1` | `ret2shell-storage-database` | `/srv/ret2shell/backend/storage/database-pv1` |             10 Gi |         150 Gi |
| Valkey        | `ret2shell-storage-cache-pv1`    | `ret2shell-storage-cache`    | `/srv/ret2shell/backend/storage/cache-pv1`    |              1 Gi |          20 Gi |
| NATS          | `ret2shell-storage-queue-pv1`    | `ret2shell-storage-queue`    | `/srv/ret2shell/backend/storage/queue-pv1`    |              1 Gi |          20 Gi |
| registry      | `ret2shell-storage-registry-pv1` | `ret2shell-storage-registry` | `/srv/ret2shell/backend/storage/registry-pv1` |             25 Gi |         350 Gi |
| VictoriaLogs  | `ret2shell-storage-logs-pv1`     | `ret2shell-storage-logs`     | `/srv/ret2shell/backend/storage/logs-pv1`     |              1 Gi |          10 Gi |

PVC `size` should be less than or equal to the corresponding PV capacity. To facilitate auditing and scaling, we recommend keeping the `*.persistence.size` in Helm values consistent with the PV capacity.

Create host directories and apply the PV template:

```bash
sudo mkdir -p /srv/ret2shell/backend/storage/{platform-pv1,database-pv1,cache-pv1,queue-pv1,registry-pv1,logs-pv1}
sudo chmod 1777 /srv/ret2shell/backend/storage/database-pv1

kubectl apply -f storage-local.yaml
kubectl get storageclass
kubectl get pv -o wide
```

Before deployment, you should see 6 PVs in the `Available` state. After Helm installation, PVCs in the platform namespace will bind to these PVs by StorageClass.

## Configuring values

Before deployment, you need to modify at least the external access address, keys, passwords, storage class, and entry method in `values.production.yaml`. The example below shows a common configuration using local static PVs and Ingress:

```yaml
global:
  storageClass: ""

platform:
  image:
    tag: "<version>"
  exposure:
    type: ingress
  ingress:
    className: nginx
    hosts:
      - host: ctf.example.com
        paths:
          - path: /
            pathType: Prefix
    tls:
      - secretName: ret2shell-tls
        hosts:
          - ctf.example.com
  config:
    auth:
      signingKey: "replace-with-strong-random-key"
    server:
      externalDomain: ctf.example.com
      externalHttps: true
      corsOrigins: "https://ctf.example.com"
    cluster:
      enabled: true
      nodeSelector: "challenge"
      enableCapture: true
  nodeSelector:
    ret.sh.cn/workload: platform
  persistence:
    enabled: true
    accessMode: ReadWriteOnce
    storageClass: ret2shell-storage-platform
    size: 32Gi

postgresql:
  mode: internal
  auth:
    password: "replace-with-random-password"
  persistence:
    enabled: true
    accessMode: ReadWriteOnce
    storageClass: ret2shell-storage-database
    size: 10Gi

valkey:
  mode: internal
  auth:
    enabled: true
    password: "replace-with-random-password"
  persistence:
    enabled: true
    accessMode: ReadWriteOnce
    storageClass: ret2shell-storage-cache
    size: 1Gi

nats:
  mode: internal
  auth:
    enabled: true
    token: "replace-with-random-token"
  persistence:
    enabled: true
    accessMode: ReadWriteOnce
    storageClass: ret2shell-storage-queue
    size: 1Gi

registry:
  mode: internal
  externalAccess:
    enabled: true
    serviceType: NodePort
    nodePort: 30310
    host: registry.example.com:30310
    insecure: true
  persistence:
    enabled: true
    accessMode: ReadWriteOnce
    storageClass: ret2shell-storage-registry
    size: 25Gi

victoriaLogs:
  mode: internal
  persistence:
    enabled: true
    accessMode: ReadWriteOnce
    storageClass: ret2shell-storage-logs
    size: 1Gi
```

`<version>` should be replaced with the downloaded release version, such as `$R2S_VERSION` from the command. When using `local-path` or another dynamic StorageClass, you can remove the `storageClass` fields for each component and set `global.storageClass` to the target StorageClass.

When choosing `NodePort + External Web Server`, the platform entry configuration is usually changed to:

```yaml
platform:
  exposure:
    type: nodePort
  service:
    nodePort: 30307
  config:
    server:
      externalDomain: ctf.example.com
      externalHttps: true
      corsOrigins: "https://ctf.example.com"
```

When the external web server handles TLS, WebSocket, static resource caching, and `/v2` registry proxy, set `externalDomain` to the actual platform domain accessed by users.

### Preparing Entry and TLS

Ingress deployment requires an Ingress Controller to already exist in the cluster. When using Nginx Ingress Controller, you can install it via Helm:

```bash
helm repo add ingress-nginx https://kubernetes.github.io/ingress-nginx
helm repo update

helm upgrade --install ingress-nginx ingress-nginx/ingress-nginx \
  -n ingress-nginx \
  --create-namespace \
  --wait

kubectl -n ingress-nginx get pods,svc -o wide
```

When the Ingress Controller is exposed via NodePort, the access port can be viewed from the Service:

```bash
kubectl -n ingress-nginx get svc ingress-nginx-controller -o wide
```

When using a real domain and 80/443 entry, you can adjust the Ingress Controller to a `hostNetwork` DaemonSet. Before executing, confirm that host 80/443 are not occupied by Traefik, Nginx, Caddy, or other services:

```bash
helm upgrade --install ingress-nginx ingress-nginx/ingress-nginx \
  -n ingress-nginx \
  --set controller.kind=DaemonSet \
  --set controller.hostNetwork=true \
  --set controller.service.type=ClusterIP \
  --wait
```

When `platform.ingress.tls.secretName` is configured in values, you need to create the TLS Secret first:

```bash
kubectl create namespace ret2shell-platform --dry-run=client -o yaml | kubectl apply -f -

kubectl -n ret2shell-platform create secret tls ret2shell-tls \
  --cert=/path/to/fullchain.cer \
  --key=/path/to/private.key
```

When using `NodePort + External Web Server`, the external web server should forward to the platform NodePort, preserving WebSocket and real client address headers. The registry proxy needs to forward the standard `/v2` path to the platform's `/api/cluster/registry/v2` path.

After entry configuration, check the port exposure status of the host and Kubernetes Services:

```bash
sudo ss -lntp
kubectl get svc -A -o wide
```

The public network usually only opens 80/443 or explicitly selected business entry ports. `6443`, `10250`, k3s Traefik high ports, platform NodePort, and registry NodePort should be restricted to trusted sources via cloud security groups, firewalls, or gateway access control.

### `global`

`global.storageClass` is the default StorageClass used by all components. Each component's `*.persistence.storageClass` can override this value. `global.imagePullSecrets` is used for private registry authentication. `global.labels` and `global.annotations` are attached to chart resources for cluster-side auditing and resource grouping.

### `platform`

`platform.image` controls the platform image source; the default repository is `ghcr.io/ret2shell/ret2shell`. `platform.image.tag` should match the downloaded Chart version; when using digest, the digest prevails.

`platform.exposure.type` supports `ingress` and `nodePort`. Ingress is suitable for exposing the platform through an in-cluster Ingress Controller. NodePort is suitable for forwarding to the platform Service from host Nginx, Caddy, or an existing gateway.

`platform.config.auth.signingKey` is used to issue platform tokens; in production, it must be replaced with a strong random key. `platform.config.server.externalDomain` and `externalHttps` determine the external addresses generated by the platform. `corsOrigins` should be set to the actual access origin, such as `https://ctf.example.com`.

`platform.config.cluster.enabled` controls the dynamic challenge container feature. `nodeSelector` is converted to a `ret.sh.cn/workload=<value>` scheduling selector for challenge pods. The example above schedules challenge pods to nodes with the `ret.sh.cn/workload=challenge` label. `enableCapture` saves challenge container interaction capture data; when capture volume is large, increase `platform.persistence.size`.

`platform.persistence.size` corresponds to `/var/lib/ret2shell`. This directory stores platform bucket, media, log, and capture data. For the 100 GiB single-event disk tier, we recommend starting from `32Gi`; for long-term practice, start from `450Gi`. The platform runs as a single-replica StatefulSet; keep `platform.replicaCount` at `1`.

`platform.serviceAccount` and `platform.rbac` control Kubernetes API permissions. By default, a ServiceAccount and ClusterRoleBinding are created. In restricted clusters, you can pre-create accounts and permissions, then set `platform.serviceAccount.create=false`, `platform.serviceAccount.name=<existing-sa>`, and `platform.rbac.create=false`.

### `postgresql`

`postgresql.mode` supports `internal` and `external`. Internal mode creates a single-instance PostgreSQL StatefulSet, Secret, Service, and PVC. For the 100 GiB single-event disk tier, we recommend starting from `10Gi`; for long-term practice, start from `150Gi`. External mode requires filling in `postgresql.external.host`, `port`, `database`, `username`, `password`, and `sslMode`. For self-managed PostgreSQL, refer to the [PostgreSQL Debian Installation Documentation](https://www.postgresql.org/download/linux/debian/).

PostgreSQL stores the platform's primary data. We recommend backing up the database before upgrading. Existing cloud databases or self-managed PostgreSQL can use external mode to reduce in-cluster disk pressure.

### `valkey`

`valkey.mode` supports `internal` and `external`. Internal mode creates a single-instance Valkey StatefulSet by default, enabling authentication and AOF persistence. For the 100 GiB single-event disk tier, we recommend starting from `1Gi`; for long-term practice, start from `20Gi`. External mode uses `valkey.external.url` in the format `redis://:<password>@host:6379/0`. For self-managed Valkey, refer to [Valkey Installation](https://valkey.io/topics/installation/).

`valkey.architecture=replication` creates a master-replica structure. In replication mode, each Valkey Pod requests a PVC of size `valkey.persistence.size`.

### `nats`

`nats.mode` supports `internal` and `external`. Internal mode creates a NATS StatefulSet with JetStream enabled. For the 100 GiB single-event disk tier, we recommend starting from `1Gi`; for long-term practice, start from `20Gi`. External mode requires filling in the fields actually used among `nats.external.host`, `port`, `token`, `user`, `password`, and `tls`. For self-managed NATS, refer to [Installing a NATS Server](https://docs.nats.io/running-a-nats-service/introduction/installation); for Kubernetes environments, refer to [NATS and Kubernetes](https://docs.nats.io/running-a-nats-service/nats-kubernetes).

`nats.replicaCount` greater than `1` enables NATS cluster routes. Each NATS Pod requests a PVC of the same size.

### `registry`

`registry.mode` supports `disabled`, `internal`, and `external`. The built-in registry is used for challenge image upload, storage, and cluster-side pulls. For the 100 GiB single-event disk tier, we recommend starting from `25Gi`; for long-term practice, start from `350Gi`. When there are many challenge images, large image layers, or multiple versions retained, prioritize scaling the registry.

`registry.externalAccess.host` must be an address reachable by Kubernetes nodes. The platform pushes images using the in-chart Service, and nodes pull images using `externalAccess.host`. When using Docker Hub, GHCR, Harbor, or a cloud vendor registry, you can set `registry.mode=external` and fill in `registry.external.server`, `external`, `username`, and `password`. For self-hosted registry, refer to the [CNCF Distribution Deployment Documentation](https://distribution.github.io/distribution/about/deploying/) or [Harbor Installation and Configuration](https://goharbor.io/docs/main/install-config/). For managed registries, refer to [Docker Hub Repositories](https://docs.docker.com/docker-hub/repos/) and [GitHub Container Registry](https://docs.github.com/packages/getting-started-with-github-container-registry/about-github-container-registry). When controlled challenge image registry is not needed, you can set `registry.mode=disabled`.

`registry.replicaCount` greater than `1` requires RWX shared storage or an equivalent shared backend. The default RWO local volume is only suitable for single-replica registry.

### `victoriaLogs`

`victoriaLogs.mode` supports `disabled`, `internal`, and `external`. Internal mode creates a single-instance VictoriaLogs StatefulSet. For the 100 GiB single-event disk tier, we recommend starting from `1Gi`; for long-term practice, start from `10Gi`. External mode uses `victoriaLogs.external.url`. For self-managed VictoriaLogs, refer to [VictoriaLogs Quick Start](https://docs.victoriametrics.com/victorialogs/quickstart/).

VictoriaLogs is used for centralized querying of platform logs and competition behavior records. Production competitions should retain this component or connect to an existing log system.

### Common Workload Configuration

All components support `resources`, `nodeSelector`, `tolerations`, `affinity`, `podAnnotations`, `podLabels`, `priorityClassName`, `topologySpreadConstraints`, and `podDisruptionBudget`. For multi-node deployments, we recommend setting `nodeSelector` for the platform and built-in base components to pin them to stable nodes, and using `platform.config.cluster.nodeSelector` to schedule challenge pods to challenge nodes.

Each component's `metrics` or `serviceMonitor` configuration is used for the Prometheus ecosystem monitoring. When the cluster already has Prometheus Operator installed, you can enable the corresponding ServiceMonitor.

## Installing the Platform

First create the platform namespace. Ingress TLS Secret, external image pull Secret, and pre-created ServiceAccount should all be placed in this namespace:

```bash
kubectl create namespace ret2shell-platform --dry-run=client -o yaml | kubectl apply -f -
```

Then render the Chart and check Kubernetes resources and values:

```bash
helm template ret2shell "./helm-chart-${R2S_VERSION}.tgz" \
  -n ret2shell-platform \
  -f values.production.yaml \
  > rendered.yaml

less rendered.yaml
```

After confirming the configuration, execute the installation:

```bash
helm upgrade --install ret2shell "./helm-chart-${R2S_VERSION}.tgz" \
  -n ret2shell-platform \
  --create-namespace \
  -f values.production.yaml \
  --wait \
  --timeout 15m
```

After installation, check the release, pods, PVCs, and entry:

```bash
helm status ret2shell -n ret2shell-platform

kubectl -n ret2shell-platform get pods,pvc,svc,ingress -o wide
kubectl get pv -o wide
kubectl -n ret2shell-challenge get all
```

When using static Local PVs, all platform PVCs should be in the `Bound` state, and the `VOLUME` column should point to the previously created `ret2shell-storage-*` PVs.

The Chart includes basic connectivity tests:

```bash
helm test ret2shell -n ret2shell-platform --logs
```

After the platform pod is running normally, access the platform through the configured Ingress domain or external web server address.

## Subsequent Upgrades

Before upgrading, save the current values and release state:

```bash
cd ~/ret2shell-deploy

helm get values ret2shell -n ret2shell-platform > "values.installed.$(date +%F).yaml"
helm history ret2shell -n ret2shell-platform
```

Pull the new Chart:

```bash
R2S_VERSION="$(curl -fsSL https://api.github.com/repos/ret2shell/ret2shell/releases/latest | jq -r '.tag_name')"

curl -fLO "https://github.com/ret2shell/ret2shell/releases/download/${R2S_VERSION}/helm-chart-${R2S_VERSION}.tgz"
curl -fLO "https://github.com/ret2shell/ret2shell/releases/download/${R2S_VERSION}/helm-chart-${R2S_VERSION}.tgz.sha256"

EXPECTED_SHA256="$(awk '{print $1}' "helm-chart-${R2S_VERSION}.tgz.sha256")"
ACTUAL_SHA256="$(sha256sum "helm-chart-${R2S_VERSION}.tgz" | awk '{print $1}')"
test "$EXPECTED_SHA256" = "$ACTUAL_SHA256"

helm show values "./helm-chart-${R2S_VERSION}.tgz" > "values.upstream.${R2S_VERSION}.yaml"
```

Check field changes according to the new default values, update `values.production.yaml`, and then upgrade:

```bash
helm upgrade --install ret2shell "./helm-chart-${R2S_VERSION}.tgz" \
  -n ret2shell-platform \
  -f values.production.yaml \
  --wait \
  --timeout 15m
```

Check status after upgrade:

```bash
kubectl -n ret2shell-platform rollout status statefulset/ret2shell-platform --timeout=5m
kubectl -n ret2shell-platform get pods,pvc -o wide
helm test ret2shell -n ret2shell-platform --logs
```

To roll back to the previous version, first view the revision, then execute rollback:

```bash
helm history ret2shell -n ret2shell-platform
helm rollback ret2shell <revision> -n ret2shell-platform --wait --timeout 15m
```

PVCs can be expanded if the corresponding StorageClass supports `allowVolumeExpansion`. PVCs cannot be directly shrunk. Adjust `*.persistence.size` and execute Helm upgrade, then check PVC capacity and pod status.

## Daily Checks and Troubleshooting

View platform components:

```bash
kubectl -n ret2shell-platform get pods -o wide
kubectl -n ret2shell-platform get statefulset,deploy,svc,pvc -o wide
kubectl -n ret2shell-platform get events --sort-by=.lastTimestamp
```

View platform logs:

```bash
kubectl -n ret2shell-platform logs statefulset/ret2shell-platform -c platform --tail=200
kubectl -n ret2shell-platform logs statefulset/ret2shell-platform -c platform -f
kubectl -n ret2shell-platform logs -l app.kubernetes.io/component=platform --since=1h
```

View challenge containers:

```bash
kubectl -n ret2shell-challenge get pods -o wide
kubectl -n ret2shell-challenge get svc -o wide
kubectl -n ret2shell-challenge get pods -l ret.sh.cn/challenge=<challenge_id> -o wide
kubectl -n ret2shell-challenge get pods -l ret.sh.cn/user=<user_id> -o wide
kubectl -n ret2shell-challenge get pods -l ret.sh.cn/team=<team_id> -o wide
kubectl -n ret2shell-challenge get pods -l 'ret.sh.cn/challenge=<challenge_id>,ret.sh.cn/user=<user_id>' -o wide
```

Debug a single challenge container:

```bash
kubectl -n ret2shell-challenge describe pod <pod-name>
kubectl -n ret2shell-challenge logs <pod-name> -c <container-name> --tail=200
kubectl -n ret2shell-challenge exec -it <pod-name> -c <container-name> -- sh
```

Check scheduling and resources:

```bash
kubectl top nodes
kubectl top pods -A
kubectl describe node <node-name>
kubectl -n ret2shell-challenge describe pod <pod-name>
```

Debug PostgreSQL:

```bash
DB_POD="$(kubectl -n ret2shell-platform get pod -l app.kubernetes.io/component=postgresql -o jsonpath='{.items[0].metadata.name}')"

kubectl -n ret2shell-platform exec -it "$DB_POD" -- sh -lc 'PGPASSWORD="$POSTGRES_PASSWORD" psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
kubectl -n ret2shell-platform logs "$DB_POD" --tail=200
```

Debug Valkey:

```bash
CACHE_POD="$(kubectl -n ret2shell-platform get pod -l app.kubernetes.io/component=valkey -o jsonpath='{.items[0].metadata.name}')"
CACHE_PASS="$(kubectl -n ret2shell-platform get secret ret2shell-valkey -o jsonpath='{.data.password}' | base64 -d)"

kubectl -n ret2shell-platform exec -it "$CACHE_POD" -- valkey-cli -a "$CACHE_PASS" ping
kubectl -n ret2shell-platform logs "$CACHE_POD" --tail=200
```

Debug NATS:

```bash
NATS_TOKEN="$(kubectl -n ret2shell-platform get secret ret2shell-nats -o jsonpath='{.data.token}' | base64 -d)"

kubectl -n ret2shell-platform run nats-debug \
  --rm -it \
  --image=natsio/nats-box \
  --restart=Never \
  --env=NATS_TOKEN="$NATS_TOKEN" \
  -- sh -lc 'nats --server nats://ret2shell-nats:4222 --auth "$NATS_TOKEN" stream ls'
```

Debug registry:

```bash
kubectl -n ret2shell-platform port-forward svc/ret2shell-registry 5000:5000
curl -fsSL http://127.0.0.1:5000/v2/
curl -fsSL http://127.0.0.1:5000/v2/_catalog
```

Debug VictoriaLogs:

```bash
kubectl -n ret2shell-platform port-forward svc/ret2shell-victoria-logs 9428:9428
curl -fsSL http://127.0.0.1:9428/metrics >/tmp/victoria-logs.metrics
curl -G 'http://127.0.0.1:9428/select/logsql/query' --data-urlencode 'query=* | limit 20'
```

Diagnose entry issues:

```bash
kubectl -n ret2shell-platform get ingress -o wide
kubectl -n ret2shell-platform describe ingress ret2shell-platform
kubectl -n ret2shell-platform get svc ret2shell-platform -o wide
kubectl -n ret2shell-platform get svc ret2shell-platform-nodeport -o wide --ignore-not-found
kubectl -n ingress-nginx get pods,svc -o wide
```

Diagnose PVC issues:

```bash
kubectl -n ret2shell-platform get pvc -o wide
kubectl -n ret2shell-platform describe pvc <pvc-name>
kubectl get storageclass -o wide
kubectl get pv -o wide
kubectl describe pv <pv-name>
```

When using local static PVs, also check on the node whether the host directory exists and is writable:

```bash
sudo ls -al /srv/ret2shell/backend/storage
sudo du -sh /srv/ret2shell/backend/storage/*
```

When troubleshooting, usually start with platform logs and events in the `ret2shell-platform` namespace, then look at the status, logs, Service, and node scheduling results of the corresponding challenge pod in the `ret2shell-challenge` namespace. Challenge container labels can directly locate users, teams, challenges, and traffic tokens.

## Pre-Launch Checks

Before officially opening the platform, we recommend completing the following checks:

| Item               | Check Method                                                                                                                                                                                             |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TLS & Domain       | Access the platform domain in a browser, confirm certificate chain, HTTPS redirect, and WebSocket are normal.                                                                                            |
| PV / PVC           | `kubectl get pv` and `kubectl -n ret2shell-platform get pvc` both show bound, and data remains in the host directory after node restart.                                                                 |
| Platform Files     | Upload images, challenge attachments, and challenge images; confirm upload, download, and display are normal.                                                                                            |
| Dynamic Containers | Start a challenge with an online environment; confirm Pod, Service, access address, and recycling flow are normal.                                                                                       |
| registry           | When using the built-in registry, confirm `/v2` proxy, image upload, and node pull are normal.                                                                                                           |
| Email              | After enabling SMTP, send a test email; confirm verification and password recovery email content is correct.                                                                                             |
| Port Exposure      | Public network only opens ports required for business entry; Kubernetes API, kubelet, Traefik high ports, platform NodePort, and registry NodePort should be restricted by security groups or firewalls. |

## Subsequent Maintenance

After in-cluster deployment is complete, continue reading the [Daily Maintenance Manual](/en-us/ret2shell/devops/3-maintainance) to establish database backup, log retention, image cleanup, platform upgrade, challenge container inspection, and emergency response procedures during competitions.
