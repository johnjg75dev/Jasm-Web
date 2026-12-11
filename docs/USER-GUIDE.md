# User Guide — Jasm-Web

Jasm-Web is a self-hosted Kasm-style streaming platform that lets you register an account, log in, launch a containerized desktop or application, and stream it to your browser via noVNC — all on a single host you own.

This guide walks through the end-user workflow step by step.

---

## Before you start

The platform runs on a single host with Docker. Make sure Docker and Docker Compose are installed, then start the platform:

```bash
docker compose up --build -d
```

Once running, open your browser to `http://localhost:8899`.

---

## 1. Register an account

1. Go to `http://localhost:8899/register`.
2. Enter a username and password.
3. Click **Create an account**.

If registration succeeds, you'll see a confirmation with a link to log in. If the username is already taken, you'll get an error and can try a different one.

> Open registration is enabled by default. If it has been disabled by the host administrator, you'll see a "Registration closed" message instead.

---

## 2. Log in

1. Go to `http://localhost:8899/login`.
2. Enter your username and password.
3. Click **Login**.

On success you'll be redirected to the home page, and the top navigation will show **Sessions** and **Logout (your-username)** links.

---

## 3. Launch a desktop session

1. Click **Sessions** in the top navigation.
2. You'll see your active sessions (none at first).
3. Choose an image from the launch list — options include Ubuntu Desktop, Android Studio, VS Code, PyCharm, and Firefox.
4. Click **Launch session**.

The platform provisions a per-user volume for you, starts a containerized desktop, and maps it to a noVNC streaming endpoint. After a moment, a success message appears and noVNC opens in a new tab.

---

## 4. Open noVNC streaming

When you launch a session, noVNC opens automatically in a new browser tab. You can also open it manually:

1. Go to **Sessions**.
2. Find your running session in the table.
3. Click **Open noVNC** next to it.

The desktop streams inside the browser. You can interact with it just like a local desktop.

---

## 5. Stop a session

1. Go to **Sessions**.
2. Find your running session in the table.
3. Click **Stop** next to it.

The session is stopped, the container is removed, and your per-user volume persists so your data is preserved for the next session.

---

## 6. Log out

1. Click **Logout (your-username)** in the top navigation.
2. You'll be redirected to the home page and signed out.

Your session cookie is cleared. To start a new desktop session, log in again.

---

## How it works (single host)

Jasm-Web runs entirely on one host using Docker Compose. Five services plus an API gateway orchestrate everything:

| Service | Port | Role |
|---|---|---|
| gateway | 8899 | Public entry point; routes to other services |
| auth | 3001 | Local registration, login, and session validation |
| session-manager | 3002 | Launches and stops desktop sessions |
| streaming | 3003 | Maps sessions to noVNC streaming endpoints |
| persistence | 3004 | Provisions per-user volumes on the host |

Each user gets an isolated volume under `/var/lib/platform/volumes` on the host, so your files persist across sessions.

---

## Troubleshooting

- **Can't reach `http://localhost:8899`** — Make sure `docker compose up --build -d` completed and all containers are healthy (`docker compose ps`).
- **Registration closed** — Open registration is disabled on this host. Contact the host administrator.
- **Launch fails** — Confirm you're logged in, then try again. Check `docker compose logs` for service errors.
- **noVNC doesn't open** — Make sure pop-ups are allowed for `localhost:8899`, then click **Open noVNC** from the Sessions page.
