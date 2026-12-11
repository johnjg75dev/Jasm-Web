# Security Baseline — Container Isolation

## Requirements

No session container may:

1. Reach the Docker socket (`/var/run/docker.sock`)
2. Reach the host filesystem or network beyond its own namespace
3. Access another user's home directory or mounted volume

## Enforcement Mechanisms

| Threat | Mitigation |
|---|---|
| Docker socket escape | Socket not mounted into container; no `docker.sock` bind mount |
| Host filesystem access | Read-only root filesystem where possible; user home mounted only into that user's container |
| Cross-user access | Each container mounts only its own user volume; no shared mounts between users |
| Network escape | Container attached to isolated bridge network; no host network mode |
| Privilege escalation | Containers run as non-root; `--cap-drop ALL` with minimal caps added back |

## Configuration

All security settings are config-driven. See `docs/CONFIGURATION.md` for the security section of the config file.

## Out of Scope

Optional Docker socket blocking — the requirement states containers **must not** reach the Docker socket, so this is enforced by default, not optional.
