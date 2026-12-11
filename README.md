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