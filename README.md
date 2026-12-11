<<<<<<< HEAD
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
=======
# Jasm-Web

Self-hosted Kasm-style streaming platform that streams containerized Linux desktops and applications to the browser, with per-user isolation and persistence.

## What it is

Jasm-Web lets users register, log in, launch a containerized desktop or app (Ubuntu Desktop, Android Studio, VS Code, PyCharm, Firefox), and stream it to the browser via noVNC — all on a single host you own. No vendor license, no vendor account.

## Project structure

```
.
├── config.yaml               # Platform config: branding, images, quotas, security
├── docker-compose.yml        # Single-host orchestration for all 5 services
├── README.md                 # This file
├── .gitignore
├── auth/                     # Auth service (port 3001) — local accounts, roles, sessions
├── gateway/                  # API gateway (port 8080) — public entry point, session stop
├── persistence/              # Persistence service (port 3004) — per-user host volumes
├── session-manager/          # Session manager (port 3002) — launch/stop sessions
├── streaming/                # Streaming service (port 3003) — session → noVNC mapping
└── docker/                   # Docker image definitions
    ├── ubuntu-desktop/
    ├── android-studio/
    ├── vs-code/
    ├── pycharm/
    └── firefox/
```

Each service contains its own `server.js`, `package.json`, `package-lock.json`, and `Dockerfile`.

## Services and ports

| Service | Port | Role |
|---|---|---|
| gateway | 8080 | Public entry point; routes to other services |
| auth | 3001 | Local user registration, login, session validation |
| session-manager | 3002 | Launches and stops desktop sessions |
| streaming | 3003 | Maps sessions to noVNC streaming endpoints |
| persistence | 3004 | Provisions per-user volumes on the host |

## Quick start (Docker)

```bash
docker compose up --build -d
```

The gateway is then available at `http://localhost:8080`. Register an account, log in, and launch a desktop from the browser.

All services read `config.yaml` via the `PLATFORM_CONFIG` environment variable, so branding, theme, image list, quotas, and security defaults can be changed without editing code.

## Docs

- `docs/PHASE-1-PLAN.md` — Phase 1 scope and acceptance criteria
- `docs/SECURITY-BASELINE.md` — container isolation rules
- `docs/CONFIGURATION.md` — config-driven customization guide
- `docs/AUTH.md` — local auth and roles
- `docs/PERSISTENCE.md` — per-user volume model
- `docs/SINGLE-HOST-DEPLOYMENT.md` — deployment instructions for a single host

## Phase 2 backlog

The following items were identified as Phase 2 / feature backlog after Phase 1 completion:

- **Audit log** — Log logins, session launches, session stops, and admin actions
- **Health checks** — Readiness and liveness endpoints for all services
- **Multi-node scheduling** — Pool of hosts instead of single-host deployment
- **Admin dashboard** — UI for managing users, images, and quotas
- **Usage analytics** — Session and resource usage reporting
- **Quotas** — Advanced CPU/RAM/SSD enforcement and throttling
- **OIDC/LDAP integration** — External identity providers beyond local auth
- **VM fallback** — Run cross-platform apps in VMs

## License

Free and self-owned. No vendor license required.
>>>>>>> origin/main
