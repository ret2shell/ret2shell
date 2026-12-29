---
title: DevOps Guide
date: 2026-01-28T19:20:46+08:00
versions: ["3.8+"]
keywords: ["ret2shell", "devops"]
license: R2SPL
licenseLink: /en-us/ret2shell/license
---

> [!TIP] Welcome to the Ret2Shell DevOps guide!
>
> This document covers everything from initial deployment to daily maintenance, system upgrades, and migration. When running a contest on Ret2Shell, this guide contains the main knowledge required for deployment, operations, and maintenance.

> [!IMPORTANT]
>
> We welcome code contributions to this project! We hope everyone can help build it into a better training and competition platform.
>
> At the same time, the authors do not mind other platform developers borrowing architectural ideas or referencing implementation code from this project, and we welcome technical exchange.
>
> As an open-source project, we hope this work can contribute in any form to the progress of human society, rather than competing in the market with a closed and conservative attitude. Even if it eventually declines, it will at least leave some technical traces in architectural exploration and implementation.

> [!DANGER]
> Although we embrace openness, please observe the project's open-source license and additional terms when **copying code / using AI to extract code** (reference of ideas is not restricted).
>
> We reserve all rights to pursue legal action against shell resale/bidding using this project, violations of the GPL-3.0-derived open-source license, paywalls at entry points, and refusal to open source.

## Before We Begin

[Ret2Shell](https://ret.sh.cn) ([ret2shell@GitHub](https://github.com/ret2shell)) was designed primarily for relatively large-scale competition needs. To optimize platform performance and avoid excessive complexity that reduces maintainability, Ret2Shell supports only [Kubernetes](https://kubernetes.io/) as the cluster management method. To simplify deployment, Ret2Shell abstracts the platform deployment and dynamic challenge container deployment into two mostly independent parts: you can deploy Ret2Shell on bare metal and have it control an external [Kubernetes](https://kubernetes.io/) cluster, deploy it with Docker and coordinate cluster management yourself, or deploy Ret2Shell directly inside a [Kubernetes](https://kubernetes.io/) cluster alongside challenge containers, relying on Kubernetes for resource scheduling.

> [!IMPORTANT]
>
> [ret2boot](/en-us/ret2shell/devops/1-deployments/4-ret2boot) is now ready for production deployment. It provides a single binary that guides you through an interactive flow to deploy Ret2Shell on a clean Linux server. For first-time deployments, single-server contests, or scenarios where you want to reduce Kubernetes operational overhead, consider using ret2boot.
> However, note that this tool may have issues in poor network environments or where communication with GitHub and Docker registries is problematic. If you are not familiar with system operations and do not know how to clean up after a network error interrupts the installation, we still recommend using the manual deployment procedures.

Operations is itself complex work that requires substantial engineering experience, and our simplified tools cannot cover every problem you may encounter. Therefore, during deployment and operation of Ret2Shell, we encourage you to carefully study [Kubernetes Tutorials](https://kubernetes.io/docs/tutorials/) and practice most of the scenarios, which will help you become familiar with the platform structure more quickly and build your own ability to respond rapidly and host competitions.

## Document Sections

1. [Platform Deployment Guide](/en-us/ret2shell/devops/1-deployments) introduces the different ways to run Ret2Shell on one or more Linux servers, and how to plan server resources and architecture according to the scale and characteristics of your competition.
2. [Platform Architecture Overview](/en-us/ret2shell/devops/2-structures) describes the operational structure and working principles of Ret2Shell, giving you a general understanding of the platform.
3. [Daily Maintenance Manual](/en-us/ret2shell/devops/3-maintainance) covers routine inspection items, log and alert collection, backup and recovery procedures, and common troubleshooting approaches.
4. [Version Upgrades and Migration](/en-us/ret2shell/devops/4-upgrade) covers version differences, canary and rollback strategies, pre- and post-migration validation steps, and compatibility and observability concerns during upgrades.
