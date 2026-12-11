# User Guide — AlphaBit Labs Streaming Platform

This guide walks you through using the platform as an end user: register, log in, launch a desktop session, stream it in your browser, stop it, and log out.

The platform runs on a single Linux host with Docker. All interaction happens through the gateway web UI at `http://<your-host-ip>:8080`.

## 1. Register an account

1. Open `http://<your-host-ip>:8080` in your browser.
2. Click **Register**.
3. Choose a username and password, then click **Create an account**.
4. If open registration is enabled, your account is created immediately and you're redirected to log in. If it's disabled, contact an administrator to create an account for you.

## 2. Log in

1. Click **Login**.
2. Enter your username and password.
3. You're signed in and taken to the home page. The top navigation now shows **Sessions** and **Logout**.

## 3. Launch a desktop session

1. From the home page, pick an image tile (Ubuntu Desktop, Android Studio, VS Code, PyCharm, or Firefox).
2. Click **Launch session**.
3. A session is created and a containerized desktop starts for you. This may take a few moments.
4. Click **Open noVNC** to open the streaming desktop in a new tab. The noVNC interface lets you interact with the desktop as if you were sitting in front of it.

Each user gets their own isolated volume, so your files and app data persist across sessions and are not visible to other users.

## 4. Stop a session

1. Go to the **Sessions** page.
2. Find your running session in the table.
3. Click **Stop**.
4. The container stops and the stream ends. Your volume persists, so your data is intact the next time you launch.

## 5. Log out

Click **Logout** in the top navigation. Your session cookie is cleared and you're returned to the home page.

## Ports and services

| Service | Port | Purpose |
|---|---|---|
| Gateway | 8080 | Web UI (open this externally) |
| Auth | 3001 | Accounts and login |
| Session Manager | 3002 | Launch and stop sessions |
| Streaming | 3003 | noVNC stream endpoints |
| Persistence | 3004 | Per-user volumes |

Only the gateway (8080) needs to be reachable from your browser; the other services run internally on the host.

## Tips

- Your data lives in your isolated volume under `/var/lib/platform/volumes/<username>` on the host. It survives container restarts and `docker compose down`.
- Add or remove available desktop images by editing the `images` list in `config.yaml`, then restart the gateway — no code changes needed.
- Session containers cannot reach the Docker socket, the host filesystem, or other users' volumes (enforced by the security baseline).

## Need admin features?

User management, image management, quota configuration, and branding are admin capabilities accessed through config and are planned for the Phase 2 admin dashboard.
