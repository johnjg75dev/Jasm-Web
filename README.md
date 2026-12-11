# Jasm-Web — AlphaBit Labs Streaming Platform

A self-hosted, Kasm-style platform that streams containerized Linux desktops and applications to the browser, with per-user isolation and persistence. Built for teams that want desktop streaming without a vendor license.

## What it does

- Launch containerized desktops and apps (Ubuntu Desktop, Android Studio, VS Code, PyCharm, Firefox) from the browser
- Stream each session via noVNC in the browser — no client install needed
- Per-user isolated volumes; each user's data persists across sessions
- Local user accounts with roles (admin / user) and optional open registration
- Config-driven branding, image list, quotas, and security settings — no code edits to customize
- Single-host deployment with Docker Compose

## Phase status

**Phase 1 (shipped)** — MVP complete: streaming registration, session lifecycle, auth validation, config validation, security baseline, gateway session stop, end-to-end verified.

**Phase 2 (backlog)** — user documentation, health checks, audit log, multi-node scheduling, admin dashboard, usage analytics, quotas, OIDC/LDAP, VM fallback.

See `docs/` for Phase 1 design documents and `docs/USER-GUIDE.md` for an end-user walkthrough.

## Quick start

You need a Linux host with Docker and Docker Compose installed (Ubuntu 22.04 LTS recommended), plus at least 4 GB RAM.

```bash
# Clone the repo
git clone https://github.com/johnjg75dev/Jasm-Web.git
cd Jasm-Web

# Create the persistence directory
sudo mkdir -p /var/lib/platform/volumes
sudo chown -R $USER:$USER /var/lib/platform

# Review config.yaml (branding, images, quotas, security), then build and start
docker compose up --build -d

# Verify all services are running
docker compose ps

# Open the gateway in your browser
open http://<your-host-ip>:8080
```

Then register an account (or log in), launch a desktop session, and open the noVNC stream from the Sessions page.

## Architecture

| Service | Port | Purpose |
|---|---|---|
| Gateway | 8080 | Web UI, auth proxy, session launch/stop |
| Auth | 3001 | Local user accounts, login, sessions |
| Session Manager | 3002 | Launch and stop desktop sessions |
| Streaming | 3003 | noVNC stream endpoints per session |
| Persistence | 3004 | Per-user volume provisioning |

Only port 8080 needs to be exposed externally; the rest are internal to the host.

All services read `config.yaml` at startup and validate required config fields, failing fast on invalid config.

## Docker images

Five desktop/app images are defined under `docker/`:

- `ubuntu-desktop`
- `android-studio`
- `vs-code`
- `pycharm`
- `firefox`

Each image includes a `Dockerfile` and `entrypoint.sh` that runs noVNC on port 6080 inside the container.

## Security baseline

Session containers:
- Do **not** mount the Docker socket
- Run as non-root with `--cap-drop ALL`
- Mount only their own user's volume at `/home/<username>`
- Attach to an isolated bridge network (no host network mode)

These settings come from the `security` section of `config.yaml` and are enforced by default.

## Stopping

```bash
docker compose down
```

User volumes persist under `/var/lib/platform/volumes` across stops.

## License

Free and self-owned — no Kasm license, no vendor account required.
