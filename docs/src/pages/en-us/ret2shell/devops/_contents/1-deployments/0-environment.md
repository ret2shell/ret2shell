---
title: Environment Preparation
date: 2026-01-28T19:20:46+08:00
versions: ["3.8+"]
keywords: ["ret2shell", "deployments", "environment", "kubernetes", "k3s"]
license: R2SPL
licenseLink: /en-us/ret2shell/license
---

> [!TIP] Recommended for beginners
>
> For your first Ret2Shell deployment, we recommend reading the [Docker Compose Deployment](/en-us/ret2shell/devops/1-deployments/3-manual-docker) first. This method can be used in production, has clear component boundaries, and is a good way to understand how the platform connects to an external Kubernetes cluster via kubeconfig.

This page introduces the system environment, server architecture, and Kubernetes basics that need to be confirmed before deploying Ret2Shell. Subsequent deployment documents assume a Debian-based Linux environment unless otherwise noted.

## System Environment

Ret2Shell is recommended to be deployed on Linux servers. The platform service itself is a single binary and can also run inside a container; PostgreSQL, Valkey, NATS, registry, VictoriaLogs, and the Kubernetes ecosystem all have more stable deployment paths on Linux.

We recommend Debian or Debian-based distributions such as Debian Stable and Ubuntu LTS. Subsequent commands, unless otherwise specified, will use Debian-based package managers, directory layouts, and systemd behavior as the default environment.

Windows Server and Unix systems can also run some components. When using these systems, you need to build platform images or binaries yourself, prepare component services such as PostgreSQL, Valkey, and NATS, and handle service daemons, logs, networking, file permissions, and container runtime differences. For production competitions, Linux is recommended to reduce deployment and troubleshooting costs.

Before deployment, prepare the following basic tools:

```bash
sudo apt update
sudo apt install -y curl ca-certificates gnupg lsb-release iproute2 iptables git gh fuse-overlayfs
```

When the server needs to directly manage Git challenge repositories, build images, or debug clusters, also prepare:

```bash
sudo apt install -y git build-essential jq
```

## Server Architecture

The resource pressure on Ret2Shell mainly comes from dynamic challenge containers, i.e., challenge pods running in Kubernetes. Platform services, databases, caches, queues, and log components consume relatively few resources in most competitions. Resource planning should first confirm the deployment method of all challenges, then estimate the peak demand for dynamic containers.

We recommend the following estimation method:

1. Estimate peak dynamic container count: `participants * 0.2`.
2. Calculate the CPU, memory, and temporary storage requirements of a single challenge environment.
3. Estimate the total resources of challenge pods based on the peak dynamic container count.
4. On top of challenge pod resource requirements, reserve approximately `1 vCPU` and `2 GiB` of memory for the platform and base components.
5. Reserve additional disk space for the OS, image cache, database, logs, platform persistent data, and burst scheduling.

For a 2,000-person scale, the dynamic container peak can be initially estimated as `2000 * 0.2 = 400`. For common lightweight challenge environments, a single-node competition can start with a 16-core CPU and 64 GiB of memory as the baseline. Challenges involving browsers, AI, blockchain, local large models, compilation services, or high-memory databases should be recalculated based on the challenge configuration, prioritizing memory and disk headroom.

Platform data for a single competition can usually be kept within `20 GiB`. For a single event, `100 GiB` of SSD usually covers the OS, k3s, platform PVCs, image cache, logs, and a small amount of backups. When maintaining the platform as a long-term practice field, disk capacity should start from `1 TiB` and scale further based on the number of challenge images, attachment size, log retention period, and backup strategy.

### Single-Server Single-Node

For a single-server single-node competition, we recommend the unified in-cluster deployment method. Platform services, PostgreSQL, Valkey, NATS, registry, VictoriaLogs, and challenge pods all run in the same Kubernetes node, managed uniformly by Helm.

This architecture is simple to deploy and suitable for small and medium-sized competitions, practice contests, and single high-spec server competitions. For a 2,000-person scale, prepare the following configuration:

| Resource | Recommended Value                                                                | Notes                                                                                                                        |
| -------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| CPU      | 16 cores or more                                                                 | The platform itself usually needs only about 1 core; most CPU is used by challenge pods.                                     |
| Memory   | 64 GiB or more                                                                   | Platform and base components usually reserve about 2 GiB; most memory pressure comes from challenge containers.              |
| Disk     | 100 GiB or more SSD for a single event; 1 TiB or more SSD for long-term practice | Holds OS, k3s, container runtime, PostgreSQL, bucket, media, registry, VictoriaLogs, image cache, and backups.               |
| Network  | Public entry + stable internal network                                           | Public entry for accessing the platform and challenge services; internal network for Kubernetes and component communication. |

This configuration is only a starting point. Challenge container resource limits, concurrent instance count, image size, and log volume will directly affect server requirements.

### Multi-Server Separated Deployment

For multi-server competitions, all servers should be in the same low-latency internal network. We recommend using the platform as the unified public entry point, placing platform services and base components on a dedicated server, and running them with Docker Compose or systemd; other servers form a Kubernetes cluster specifically for running challenge containers.

This architecture separates platform data and challenge compute, making it easier to scale challenge nodes. The resource estimation method is the same as for a single node: first estimate the peak number of challenge pods, then calculate total requirements based on the CPU and memory requested by challenge containers. The platform server usually only needs to handle Web/API, database, cache, queue, file storage, and log write pressure. The public entry point should be concentrated on the platform server or a unified gateway, with the platform-configured traffic mapping providing challenge access addresses.

The platform server and Kubernetes cluster must ensure the following connectivity:

| Direction                                                 | Purpose                                                                                                                 |
| --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Platform server -> Kubernetes API                         | Create, query, renew, and delete challenge pods and services.                                                           |
| Kubernetes nodes -> registry                              | Pull challenge images. The registry can be the built-in registry, Docker Hub, GHCR, Harbor, or a cloud vendor registry. |
| Platform server -> database / cache / queue / log service | Platform runtime dependencies.                                                                                          |
| Users -> platform public entry                            | Access Web, API, WebSocket, and optional registry proxy.                                                                |
| Users -> challenge entry                                  | Access challenge services exposed by traffic scripts, Ingress, NodePort, or external gateways.                          |

### Multi-Node Unified In-Cluster Deployment

You can also deploy the platform and base components inside a multi-node Kubernetes cluster. Note that the platform currently runs as a single-replica StatefulSet; we recommend labeling nodes to pin the platform to a dedicated or stable node and scheduling challenge pods to other nodes.

Example node labels:

```bash
kubectl label node platform-node ret.sh.cn/workload=platform
kubectl label node worker-1 ret.sh.cn/workload=challenge
kubectl label node worker-2 ret.sh.cn/workload=challenge
```

The platform Helm values can set `platform.nodeSelector` for the platform service and a default `[cluster].node_selector` for challenge containers. The platform also supports configuring node selectors per competition, so challenge pods can run on specified node groups.

This method is suitable for teams already familiar with Kubernetes operations. Before deployment, plan persistent volumes, node labels, pod resource limits, image cache, log collection, and recovery procedures after node failures.

## Preparing the Kubernetes Environment

Dynamic challenge environments depend on Kubernetes. You can use managed Kubernetes from cloud vendors such as Google Cloud Platform, AWS, Azure, Alibaba Cloud, Tencent Cloud, etc., or build your own cluster. For first-time competitions and teams unfamiliar with Kubernetes, we recommend k3s as the production choice. k3s has few components and a clear installation path, making it suitable for small and medium-scale CTF platforms.

### Pre-Start Configuration for k3s

CTF platforms rapidly create and delete large numbers of lightweight pods. Kubernetes' default per-node pod limit of `110` is usually insufficient. We recommend configuring the Pod CIDR, per-node Pod CIDR mask, and kubelet `maxPods` before starting k3s for the first time.

These parameters should be determined before cluster creation and cannot be smoothly modified in subsequent deployment stages. For test clusters that have already been started, we recommend rebuilding before adjusting to avoid inconsistent network planning and node pod capacity.

Recommended configuration:

```bash
sudo mkdir -p /etc/rancher/k3s

sudo tee /etc/rancher/k3s/config.yaml >/dev/null <<'EOF'
cluster-cidr: 10.42.0.0/16
kube-controller-manager-arg:
  - node-cidr-mask-size=20
kubelet-arg:
  - config=/etc/rancher/k3s/kubelet.config
EOF

sudo tee /etc/rancher/k3s/kubelet.config >/dev/null <<'EOF'
apiVersion: kubelet.config.k8s.io/v1beta1
kind: KubeletConfiguration
maxPods: 3073
EOF
```

`node-cidr-mask-size=20` allocates a larger Pod address range to a single node, suitable for scenarios with large numbers of lightweight pods starting and stopping quickly. `maxPods: 3072` removes the kubelet default pod limit. The actual runnable number is still constrained by node CPU, memory, Pod CIDR, CNI, image pull speed, and system parameters.

### Choosing the Platform Entry Method

The platform recommends one of the following two entry methods:

| Method                         | Applicable Scenario                                        | Notes                                                                                                                                               |
| ------------------------------ | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ingress                        | Platform and gateway both run inside Kubernetes            | Use Ingress Controller to uniformly expose platform services and TLS.                                                                               |
| NodePort + External Web Server | Want host Nginx/Caddy or existing gateway to manage 80/443 | Platform service is exposed to the external web server via NodePort, which then handles TLS, static resources, WebSocket, and registry `/v2` proxy. |

When choosing `NodePort + External Web Server`, the host Nginx/Caddy or existing gateway needs to use 80/443. k3s' built-in Traefik will write iptables rules for 80/443 via ServiceLB by default. We recommend moving Traefik's exposed ports to high-numbered ports before starting k3s for the first time, leaving 80/443 for the external web server:

```bash
sudo mkdir -p /var/lib/rancher/k3s/server/manifests

sudo tee /var/lib/rancher/k3s/server/manifests/traefik-config.yaml >/dev/null <<'EOF'
apiVersion: helm.cattle.io/v1
kind: HelmChartConfig
metadata:
  name: traefik
  namespace: kube-system
spec:
  valuesContent: |-
    ports:
      web:
        exposedPort: 10080
      websecure:
        exposedPort: 10443
EOF
```

Deployments that do not use Traefik at all can disable the built-in Traefik before startup:

```bash
sudo tee -a /etc/rancher/k3s/config.yaml >/dev/null <<'EOF'
disable:
  - traefik
EOF
```

### Installing the k3s Control Plane

Complete the prerequisite configuration before starting k3s. `INSTALL_K3S_EXEC="server"` writes k3s systemd startup parameters, and the previously written `/etc/rancher/k3s/config.yaml` and kubelet configuration will be read when the service starts.

```bash
curl -sfL https://get.k3s.io | INSTALL_K3S_EXEC="server" sh -
```

After installation, check node status:

```bash
sudo k3s kubectl get nodes -o wide
sudo k3s kubectl get pods -A
```

For regular users who need to use kubeconfig, copy the configuration and fix permissions:

```bash
mkdir -p ~/.kube
sudo cp /etc/rancher/k3s/k3s.yaml ~/.kube/config
sudo chown "$USER:$USER" ~/.kube/config
```

### Installing on Mainland China Servers

For servers in mainland China, we recommend using the Rancher mirror installation script and configuring common image registry mirrors before startup. Mirror availability varies with network conditions; before deployment, confirm that the server can access the corresponding addresses.

```bash
sudo mkdir -p /etc/rancher/k3s

sudo tee /etc/rancher/k3s/registries.yaml >/dev/null <<'EOF'
mirrors:
  'docker.io':
    endpoint:
      - 'https://docker.1ms.run'
  'ghcr.io':
    endpoint:
      - 'https://ghcr.m.daocloud.io'
  'gcr.io':
    endpoint:
      - 'https://gcr.m.daocloud.io'
  'quay.io':
    endpoint:
      - 'https://quay.m.daocloud.io'
  'registry.k8s.io':
    endpoint:
      - 'https://k8s.m.daocloud.io'
EOF
```

If `/etc/rancher/k3s/registries.yaml` is modified after k3s is installed, k3s must be restarted for it to take effect:

```bash
sudo systemctl restart k3s
```

Start the control plane:

```bash
curl -sfL https://rancher-mirror.rancher.cn/k3s/k3s-install.sh \
  | INSTALL_K3S_MIRROR=cn INSTALL_K3S_EXEC="server" sh -
```

### Adding Worker Nodes

Multi-node clusters need to read the join token on the control plane:

```bash
sudo cat /var/lib/rancher/k3s/server/node-token
```

On the worker node, first write the same kubelet configuration:

```bash
sudo mkdir -p /etc/rancher/k3s

sudo tee /etc/rancher/k3s/config.yaml >/dev/null <<'EOF'
kubelet-arg:
  - config=/etc/rancher/k3s/kubelet.config
EOF

sudo tee /etc/rancher/k3s/kubelet.config >/dev/null <<'EOF'
apiVersion: kubelet.config.k8s.io/v1beta1
kind: KubeletConfiguration
maxPods: 32768
EOF
```

Then join the cluster:

```bash
curl -sfL https://get.k3s.io \
  | K3S_URL=https://<control-plane-ip>:6443 K3S_TOKEN=<node-token> sh -
```

Worker nodes in mainland China can use the mirror script:

```bash
curl -sfL https://rancher-mirror.rancher.cn/k3s/k3s-install.sh \
  | INSTALL_K3S_MIRROR=cn K3S_URL=https://<control-plane-ip>:6443 K3S_TOKEN=<node-token> sh -
```

After nodes join, we recommend labeling challenge nodes:

```bash
kubectl label node worker-1 ret.sh.cn/workload=challenge
kubectl label node worker-2 ret.sh.cn/workload=challenge
```

## Further Reading

After environment preparation, proceed to the formal deployment flow based on your actual architecture:

1. [Using ret2boot](/en-us/ret2shell/devops/1-deployments/4-ret2boot): complete system pre-checks, Kubernetes, Helm, gateway, platform, and base component deployment through an interactive installer on a single Linux server.
2. [Unified In-Cluster Deployment](/en-us/ret2shell/devops/1-deployments/1-manual-cluster): platform services, base components, and challenge containers are all deployed in Kubernetes.
3. [Bare Metal / systemd Deployment](/en-us/ret2shell/devops/1-deployments/2-manual-baremental): platform services and base components run directly on the server; Kubernetes can be attached as an external challenge cluster.
4. [Docker Compose Deployment](/en-us/ret2shell/devops/1-deployments/3-manual-docker): platform services and base components are managed with Compose, suitable for a standalone platform node or small-scale deployment.
