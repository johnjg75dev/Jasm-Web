# Persistence — Per-User Volumes

## Overview

Each user account gets its own mounted volume where all persistence is stored. This includes home directories, downloaded files, app data, and any state created during a session.

## Volume Model

- One volume per user, provisioned on first login
- Volume mounted at `/home/<username>` inside the user's container
- Volume persists across sessions — data survives container restarts
- Volumes are isolated: user A cannot see user B's volume

## Storage Location

Configured via `persistence.base_path` in `config.yaml`. Default: `/var/lib/platform/volumes`.

Each user's volume lives at `<base_path>/<username>/`.

## Lifecycle

1. User registers → volume directory created
2. User launches session → volume mounted into container at `/home/<username>`
3. User ends session → container stops, volume persists on host
4. User returns → same volume remounted, data intact

## Quotas

Per-image quota defaults (CPU, memory, max sessions) are set in config. Advanced per-resource quotas (min/max, throttling) are Phase 2+.

## Out of Scope

- NFS or remote storage backends (Phase 2+)
- Cross-user volume sharing
- Volume snapshots/backups
