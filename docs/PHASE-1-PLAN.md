# Phase 1 Plan — Kasm-Style Streaming Platform MVP

## Scope

Build a single-host, self-hosted platform that streams containerized Linux desktops and applications to the browser, with per-user isolation and persistence. This is Phase 1 of a phased rollout.

## Confirmed Phase 1 Scope (per your direction)

| Decision | Your answer |
|---|---|
| First images | Ubuntu Desktop, Android Studio, VS Code, JetBrains PyCharm, Firefox |
| Auth | Local user/role database with optional open registration |
| Architecture | Single host now, structured for multi-node pooling later |
| Persistence | Each user account gets its own mounted volume |
| License model | Free and self-owned — no Kasm license, no vendor account |

## Goals

1. Gateway + session manager that launches containers on demand
2. Browser-based streaming (noVNC-style) for desktop images
3. Per-user sessions with isolated home directories
4. Simple local auth + basic quota
5. Config-driven branding, theme, images, and defaults (customization without code edits)
6. Security baseline: containers blocked from Docker socket, host, and other users' homes

## Deliverables

- `docs/PHASE-1-PLAN.md` — this plan
- `docs/SECURITY-BASELINE.md` — container isolation rules
- `docs/CONFIGURATION.md` — config-driven customization guide
- `docs/AUTH.md` — local auth and roles
- `docs/PERSISTENCE.md` — per-user volume model
- Source code for gateway, session manager, auth, and streaming
- Docker images for each confirmed desktop/app
- Deployment instructions for single host

## Acceptance Criteria

- [ ] A user can register/log in via local accounts
- [ ] A user can launch a containerized desktop (Ubuntu) from the browser
- [ ] Streaming works via noVNC in the browser
- [ ] Each user gets an isolated home directory on their own mounted volume
- [ ] Containers cannot reach the Docker socket, the host, or other users' homes
- [ ] Branding, theme, images, and defaults are configurable via a config file (no code edits)
- [ ] Basic quota enforcement (e.g., max concurrent sessions per user)
- [ ] Admin can add/remove images via config

## Out of Scope for Phase 1

- Multi-node scheduling / hardware allocation pool
- VM fallback for cross-platform apps
- Per-application streaming (desktop only in Phase 1)
- OIDC/LDAP integration (local auth only)
- Advanced quota enforcement (CPU/RAM/SSD min/max, throttling)
- Image registry customization beyond config-driven image list

## Next Steps

1. Review and approve this plan
2. Create the execution task(s) to build the MVP
3. Implement gateway, session manager, auth, and streaming
4. Build and test Docker images for each confirmed desktop/app
5. Document security baseline and configuration model
