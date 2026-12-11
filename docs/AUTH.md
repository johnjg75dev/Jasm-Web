# Authentication — Local Users and Roles

## Overview

Phase 1 uses a local user/role database. Optional open registration allows new users to create accounts without admin intervention.

## User Model

- `id` — unique user identifier
- `username` — login name, unique
- `password_hash` — bcrypt hash
- `role` — `admin` or `user`
- `created_at` — account creation timestamp

## Roles

| Role | Capabilities |
|---|---|
| `admin` | Manage users, images, quotas, branding config |
| `user` | Launch sessions, view own sessions, manage own profile |

## Open Registration

When `auth.open_registration` is `true` in config, unauthenticated users can register. New accounts default to the `user` role. When `false`, only admins can create accounts.

## Session Binding

Each authenticated session is bound to the user who created it. Containers launched under a session mount only that user's volume.

## Out of Scope

- OIDC/LDAP integration (Phase 3 or later)
- Single sign-on
- Multi-factor authentication
