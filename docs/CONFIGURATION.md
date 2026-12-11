# Configuration — Config-Driven Customization

## Overview

Branding, theme, images, defaults, quotas, and security settings are all configuration, not code edits. The platform reads a single config file at startup.

## Config File Location

`config.yaml` (or `config.json`) at the project root. Path is overridable via `PLATFORM_CONFIG` environment variable.

## Example Config

```yaml
server:
  host: "0.0.0.0"
  port: 8899
  domain_pattern: "*.alphabitlabs.local"

auth:
  mode: "local"            # local user/role database
  open_registration: true  # optional open registration
  default_role: "user"

branding:
  app_name: "AlphaBit Labs Streaming"
  logo_url: "/static/logo.png"
  primary_color: "#0066cc"
  theme: "light"

images:
  - id: ubuntu-desktop
    name: "Ubuntu Desktop"
    image: "alphabitlabs/ubuntu-desktop:latest"
    type: "desktop"
    vnc_port: 5900
    default_quota:
      max_sessions: 1
      cpu_limit: "2"
      memory_limit: "4g"
  - id: firefox
    name: "Firefox"
    image: "alphabitlabs/firefox:latest"
    type: "desktop"
    vnc_port: 5900
    default_quota:
      max_sessions: 2
      cpu_limit: "1"
      memory_limit: "2g"

persistence:
  base_path: "/var/lib/platform/volumes"
  per_user_volume: true

security:
  block_docker_socket: true
  block_host_access: true
  block_cross_user_access: true
  run_as_non_root: true
  cap_drop_all: true
```

## Customization Without Code Edits

- **Branding**: Change `branding.*` fields for app name, logo, colors, theme
- **Images**: Add/remove entries under `images.*` to change available desktops/apps
- **Quotas**: Set `default_quota` per image for CPU, memory, session limits
- **Auth**: Toggle `open_registration`, change `default_role`
- **Security**: Toggle `block_docker_socket`, `block_host_access`, etc.

## Schema Validation

The platform validates the config at startup and fails fast on invalid or missing required fields.
