---
title: Using ret2boot
date: 2026-01-28T19:20:46+08:00
versions: ["3.10+"]
keywords: ["ret2shell", "deployments", "ret2boot"]
license: R2SPL
licenseLink: /en-us/ret2shell/license
---

ret2boot is the interactive installer for Ret2Shell. It is distributed as a single binary and can complete system pre-checks, Kubernetes initialization, Helm configuration, gateway deployment, platform deployment, and installation state recording on a Linux server.

ret2boot can currently be used for production deployment. It is suitable for first-time deployment, single-server single-node competitions, practice field quick setup, and scenarios where you want to reduce Kubernetes operational overhead. For existing Kubernetes clusters, multi-node scheduling plans, or scenarios requiring full control over Helm values, you can continue using [Unified In-Cluster Deployment](/en-us/ret2shell/devops/1-deployments/1-manual-cluster).

> [!IMPORTANT]
>
> [ret2boot](/en-us/ret2shell/devops/1-deployments/4-ret2boot) is ready for production deployment. It provides a single binary that guides you through an interactive flow to deploy Ret2Shell on a clean Linux server. For first-time deployment, single-server competitions, or scenarios where you want to reduce Kubernetes operational overhead, consider using ret2boot.
> However, note that this tool may have issues in poor network environments or where communication with GitHub and Docker registries is problematic. If you are not familiar with system operations and do not know how to clean up after a network error interrupts the installation, we still recommend using the manual deployment procedures.

## Preparing the Server

Prepare a clean Linux server. We recommend Debian or Debian-based distributions, and confirm CPU, memory, and disk space according to the resource estimation method in [Environment Preparation](/en-us/ret2shell/devops/1-deployments/0-environment).

The server needs to meet the following requirements:

| Item         | Requirement                                                                                                             |
| ------------ | ----------------------------------------------------------------------------------------------------------------------- |
| OS           | Linux, recommended Debian Stable or Ubuntu LTS.                                                                         |
| Architecture | Current release provides `x86_64-unknown-linux-musl` precompiled package.                                               |
| Permissions  | Current user can use `sudo`, or use root directly.                                                                      |
| Network      | Server can access GitHub, container image registries, and the public entry used by the competition domain.              |
| Ports        | Public entry usually needs 80/443; challenge services need corresponding ports opened according to the deployment plan. |
| Disk         | Single event recommended starting from `100 GiB` SSD; long-term practice field recommended starting from `1 TiB` SSD.   |

## Downloading ret2boot

Go to the [ret2boot GitHub Release](https://github.com/ret2shell/ret2boot/releases) page and download the latest Linux binary archive and corresponding `.sha256` checksum file. Current release package naming format:

```text
ret2boot-<version>-x86_64-unknown-linux-musl.tar.gz
ret2boot-<version>-x86_64-unknown-linux-musl.tar.gz.sha256
```

You can also download the latest version directly on the server:

```bash
R2B_VERSION="$(curl -fsSL https://api.github.com/repos/ret2shell/ret2boot/releases/latest | sed -n 's/.*"tag_name": "\(.*\)".*/\1/p' | head -n1)"
R2B_TARGET="x86_64-unknown-linux-musl"

curl -fLO "https://github.com/ret2shell/ret2boot/releases/download/${R2B_VERSION}/ret2boot-${R2B_VERSION}-${R2B_TARGET}.tar.gz"
curl -fLO "https://github.com/ret2shell/ret2boot/releases/download/${R2B_VERSION}/ret2boot-${R2B_VERSION}-${R2B_TARGET}.tar.gz.sha256"
sha256sum -c "ret2boot-${R2B_VERSION}-${R2B_TARGET}.tar.gz.sha256"
tar -xzf "ret2boot-${R2B_VERSION}-${R2B_TARGET}.tar.gz"
```

## Installing to System Path

Place the extracted `ret2boot` binary in `/usr/local/bin` and make it executable:

```bash
sudo cp ret2boot /usr/local/bin/ret2boot
sudo chmod +x /usr/local/bin/ret2boot
ret2boot --version
```

`/usr/local/bin` is usually already in the system `PATH`. If the command cannot be found directly, you can re-login to the shell or use the full path `/usr/local/bin/ret2boot`.

## Running Installation

Run ret2boot, then follow the prompts:

```bash
sudo ret2boot
```

ret2boot will complete language selection, permission confirmation, system pre-check, deployment questionnaire, installation plan confirmation, and actual installation in sequence. The installation flow records the current state; the default configuration file is located at:

```text
~/.config/ret2boot/config.toml
```

After installation is interrupted, running `sudo ret2boot` again can continue processing unfinished steps. Before running, we recommend preparing the following information:

| Information               | Purpose                                                                                                        |
| ------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Platform access domain    | Used to generate platform external access address, TLS, and CORS configuration.                                |
| Entry method              | Used to select gateway, certificate, and 80/443 exposure method.                                               |
| Server resources          | Used to confirm Kubernetes, platform PVC, and challenge container resource planning.                           |
| Challenge container needs | Used to estimate peak challenge pod count, CPU, memory, and disk headroom.                                     |
| External component choice | Used to decide whether PostgreSQL, Valkey, NATS, registry, and VictoriaLogs use built-in or external services. |

## Post-Installation Checks

After installation, first check the platform service and Kubernetes status:

```bash
kubectl get nodes -o wide
kubectl get pods -n ret2shell-platform
kubectl get pods -n ret2shell-challenge
```

Then visit the configured domain, enter the Ret2Shell web page, and complete platform initialization and competition configuration. When domain, certificate, reverse proxy, registry, or challenge entry is abnormal, you can return to ret2boot to continue synchronizing configuration:

```bash
sudo ret2boot sync
```

## Subsequent Maintenance

ret2boot provides common lifecycle commands:

| Command                   | Purpose                                               |
| ------------------------- | ----------------------------------------------------- |
| `sudo ret2boot install`   | Execute a new installation flow.                      |
| `sudo ret2boot update`    | Update an existing deployment.                        |
| `sudo ret2boot sync`      | Synchronize configuration with current cluster state. |
| `sudo ret2boot uninstall` | Remove components managed by ret2boot.                |

Daily inspection, log viewing, challenge container location, and database debugging can continue to refer to the [Daily Maintenance Manual](/en-us/ret2shell/devops/3-maintainance). When manual adjustment of Helm values, PVC expansion, or fine-grained scheduling control in multi-node clusters is needed, refer to the maintenance flow in [Unified In-Cluster Deployment](/en-us/ret2shell/devops/1-deployments/1-manual-cluster).
