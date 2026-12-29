---
title: Platform Deployment
date: 2026-01-28T19:20:46+08:00
versions: ["3.8+"]
keywords: ["ret2shell", "deployments", "kubernetes"]
license: R2SPL
licenseLink: /en-us/ret2shell/license
---

This document details the deployment steps for Ret2Shell, covering front-end and back-end components as well as required external services. For development environment setup (including hot reload and debugging), see the [Code Documentation](/en-us/ret2shell/documentation). For post-installation configuration details and usage, see the [Daily Maintenance Manual](/en-us/ret2shell/devops/3-maintainance) and the [User Manual](/en-us/ret2shell/manual).

## Infrastructure Overview

Ret2Shell depends on the following components/services. Each deployment method explains how to deploy these components and the configuration items to fill in on the Ret2Shell side. If you already have equivalent services or cloud-managed services, Ret2Shell can usually reuse them directly.

| Service                                                        | Purpose                                | Config Section     |
| -------------------------------------------------------------- | -------------------------------------- | ------------------ |
| [PostgreSQL](https://www.postgresql.org) (16+)                 | Primary database for platform data     | [database]         |
| [Valkey](https://valkey.io) (7+)                               | Session cache, token store, rate limit | [cache]            |
| [NATS JetStream](https://nats.io) (2.8+)                       | Message queue for background workers   | [queue]            |
| [Kubernetes](https://kubernetes.io) (1.24+) (optional)         | Challenge container orchestration      | [cluster]          |
| [VictoriaLogs](https://victoriametrics.com) (1.33+) (optional) | Centralized log storage                | [logging].victoria |

Kubernetes and VictoriaLogs are both optional. Kubernetes provides the dynamic challenge container environment, and VictoriaLogs provides logging and behavior tracing.

> [!WARNING] In general, we recommend deploying and configuring all service components to get full service support.
>
> - If server specs are limited and the challenges do not involve web audit/penetration, binary vulnerability auditing, AI, smart contracts, or other scenarios that require an online environment, Kubernetes can be omitted.
> - When you lack your own log management and analysis system, we usually do not recommend omitting VictoriaLogs. Ret2Shell uses it to help you track anomalous requests, fully record participant behavior during a competition, and provide early warning and evidence retention for possible platform attacks.

## Deployment Paths

Before starting deployment, we recommend reading [Environment Preparation](/en-us/ret2shell/devops/1-deployments/0-environment) to confirm system environment, server architecture, resource estimation, and Kubernetes basic configuration.

After environment preparation, choose a production deployment mode based on your actual architecture:

1. [Using ret2boot](/en-us/ret2shell/devops/1-deployments/4-ret2boot): complete system pre-checks, Kubernetes, Helm, gateway, platform, and base component deployment through an interactive installer on a single Linux server.
2. [Unified In-Cluster Deployment](/en-us/ret2shell/devops/1-deployments/1-manual-cluster): platform services, base components, and challenge containers are all deployed in Kubernetes.
3. [Bare Metal / systemd Deployment](/en-us/ret2shell/devops/1-deployments/2-manual-baremental): platform services and base components run directly on the server; Kubernetes can be attached as an external challenge cluster.
4. [Docker Compose Deployment](/en-us/ret2shell/devops/1-deployments/3-manual-docker): platform services and base components are managed with Compose, suitable for a standalone platform node or small-scale deployment.
