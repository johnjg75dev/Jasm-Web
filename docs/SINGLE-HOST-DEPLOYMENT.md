# Single-Host Deployment Instructions

Deploy the AlphaBit Labs Streaming Platform on a single Linux host. These steps cover Docker setup, image builds, configuration, and launch.

## Prerequisites

- A Linux host (Ubuntu 22.04 LTS recommended)
- `docker` and `docker-compose` installed
- Root or sudo access
- At least 4 GB RAM and 2 CPU cores (8 GB RAM recommended)

## Step 1 — Install Docker

```bash
# Add Docker's official GPG key and repository
sudo apt-get update
sudo apt-get install -y ca-certificates curl gnupg
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] \
  https://download.docker.com/linux/ubuntu \
  $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | \
  sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

# Allow your user to run docker without sudo
sudo usermod -aG docker $USER
newgrp docker
```

## Step 2 — Clone the project

```bash
git clone <your-platform-repo>
cd alpha-bit-platform
```

## Step 3 — Configure

Review and edit `config.yaml` for branding, image list, quotas, and security settings. The defaults match the Phase 1 confirmed images:

- Ubuntu Desktop
- Android Studio
- VS Code
- JetBrains PyCharm
- Firefox

Key settings to review:

| Setting | Purpose |
|---|---|
| `server.port` | Gateway port (default 8080) |
| `auth.open_registration` | Allow self-registration (default true) |
| `images[*]` | Add/remove available desktop images |
| `persistence.base_path` | Where user volumes live (default `/var/lib/platform/volumes`) |

## Step 4 — Create the persistence directory

```bash
sudo mkdir -p /var/lib/platform/volumes
sudo chown -R $USER:$USER /var/lib/platform
```

## Step 5 — Build and start all services

```bash
docker compose up --build -d
```

This builds the gateway, auth, session manager, streaming, and persistence services, then starts them all.

## Step 6 — Verify

Check that all containers are running:

```bash
docker compose ps
```

Open the gateway in your browser:

```
http://<your-host-ip>:8080
```

Register a user (or log in if open registration is off), then launch a desktop. Streaming is served through noVNC in the browser.

## Ports

| Service | Container port | Host port |
|---|---|---|
| Gateway | 8080 | 8080 |
| Auth | 3001 | 3001 |
| Session Manager | 3002 | 3002 |
| Streaming | 3003 | 3003 |
| Persistence | 3004 | 3004 |

Only port 8080 needs to be exposed externally; the rest are internal.

## Managing images

Add or remove desktop images by editing the `images` list in `config.yaml`, then restart the gateway:

```bash
docker compose restart gateway
```

No code changes are required.

## Stopping

```bash
docker compose down
```

User volumes persist under `/var/lib/platform/volumes` across stops.

## Security notes

- Containers run as non-root with `--cap-drop ALL`.
- The Docker socket is **not** mounted into session containers.
- Each container mounts only its own user's volume.
- Containers attach to an isolated bridge network (no host network mode).

These settings come from `config.yaml` under the `security` section and are enforced by default.
