const http = require('http');
const fs = require('fs');
const yaml = require('js-yaml');

const CONFIG_PATH = process.env.PLATFORM_CONFIG || './config.yaml';
let config = {};
try { config = yaml.load(fs.readFileSync(CONFIG_PATH, 'utf8')); } catch (e) {
  console.warn('Gateway: could not load config:', e.message);
}

function validateConfig() {
  const errors = [];
  if (!config.server || !config.server.port) errors.push('server.port is required');
  if (!config.images || !Array.isArray(config.images) || config.images.length === 0) errors.push('images is required and must be a non-empty array');
  if (errors.length > 0) {
    console.error('Gateway: invalid config:', errors.join(', '));
    process.exit(1);
  }
}

validateConfig();

const GATEWAY_PORT = config.server?.port ?? 8899;
const BRANDING = config.branding || {};
const IMAGES = config.images || [];
const AUTH_URL = 'http://localhost:3001';
const SESSION_URL = 'http://localhost:3002';
const STREAM_URL = 'http://localhost:3003';
const PERSIST_URL = 'http://localhost:3004';

function htmlPage(title, body) {
  const primary = BRANDING.primary_color || '#0066cc';
  const appName = BRANDING.app_name || 'AlphaBit Labs Streaming';
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${title} — ${appName}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; background: #f3f4f6; color: #111827; }
  header { background: #1f2937; color: #fff; padding: 1rem 2rem; display: flex; align-items: center; gap: 1rem; }
  .brand { font-weight: 700; font-size: 1.25rem; letter-spacing: 0.5px; color: #fff; text-decoration: none; }
  .brand span { color: ${primary}; }
  nav { margin-left: auto; }
  nav a { color: #e5e7eb; text-decoration: none; margin-left: 1.5rem; font-size: 0.95rem; }
  nav a:hover { color: #fff; }
  main { max-width: 900px; margin: 2rem auto; padding: 0 1rem; }
  .card { background: #fff; border-radius: 8px; padding: 1.5rem; box-shadow: 0 1px 3px rgba(0,0,0,0.1); margin-bottom: 1.5rem; }
  h1 { font-size: 1.5rem; margin-bottom: 0.5rem; color: #111827; }
  h2 { font-size: 1.25rem; margin-top: 1rem; color: #111827; }
  label { display: block; margin: 0.5rem 0 0.25rem; font-weight: 600; color: #374151; }
  input[type="text"], input[type="password"], select { width: 100%; padding: 0.5rem; border: 1px solid #d1d5db; border-radius: 6px; font-size: 1rem; margin-bottom: 1rem; }
  button { background: ${primary}; color: #fff; border: none; padding: 0.6rem 1.25rem; border-radius: 6px; font-weight: 600; cursor: pointer; font-size: 1rem; }
  button:hover { opacity: 0.9; }
  button.secondary { background: #6b7280; }
  button.danger { background: #dc2626; }
  button:disabled { opacity: 0.5; cursor: not-allowed; }
  .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
  .msg { margin-top: 0.75rem; padding: 0.75rem; border-radius: 6px; font-size: 0.95rem; }
  .msg.error { background: #fee2e2; color: #991b1b; border: 1px solid #fecaca; }
  .msg.success { background: #dcfce7; color: #166534; border: 1px solid #bbf7d0; }
  table { width: 100%; border-collapse: collapse; margin-top: 1rem; }
  th, td { text-align: left; padding: 0.75rem; border-bottom: 1px solid #e5e7eb; }
  th { color: #374151; font-size: 0.875rem; text-transform: uppercase; }
  .badge { display: inline-block; padding: 0.15rem 0.5rem; border-radius: 999px; font-size: 0.75rem; font-weight: 600; }
  .badge.running { background: #dcfce7; color: #166534; }
  .badge.stopped { background: #fecaca; color: #991b1b; }
  .hidden { display: none; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 1rem; margin-top: 1rem; }
  .tile { border: 1px solid #e5e7eb; border-radius: 8px; padding: 1rem; background: #fff; }
  .tile h3 { font-size: 1rem; margin-bottom: 0.5rem; }
  .tile p { font-size: 0.875rem; color: #4b5563; margin-bottom: 0.75rem; }
  .muted { color: #6b7280; font-size: 0.875rem; }
  a { color: ${primary}; text-decoration: none; }
  a:hover { text-decoration: underline; }
</style>
</head>
<body>
<header>
  <a href="/" class="brand">${appName}<span>${BRANDING.theme ? ' · ' + BRANDING.theme : ''}</span></a>
  <nav id="nav"></nav>
</header>
<main>${body}</main>
<script>
  const appName = ${JSON.stringify(appName)};
  function setAuthUI(authenticated, username) {
    const nav = document.getElementById('nav');
    if (authenticated) {
      nav.innerHTML = '<a href="/sessions">Sessions</a> <a href="/logout" style="color:#fca5a5;">Logout (' + username + ')</a>';
    } else {
      nav.innerHTML = '<a href="/login">Login</a> <a href="/register">Register</a>';
    }
  }
  async function loadSession() {
    try {
      const r = await fetch('/auth/me', { credentials: 'include' });
      if (r.ok) {
        const u = await r.json();
        setAuthUI(true, u.username);
        return u;
      }
    } catch (e) {}
    setAuthUI(false, null);
    return null;
  }
  loadSession();
  async function stopSession(sessionId) {
    if (!confirm('Stop this session?')) return;
    const r = await fetch('/sessions/' + sessionId, { method: 'DELETE', credentials: 'include' });
    if (r.ok) location.reload();
    else alert('Failed to stop session');
  }
</script>
</body>
</html>`;
}

function sendHtml(res, status, html) {
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Length': Buffer.byteLength(html) });
  res.end(html);
}

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) });
  res.end(body);
}

async function proxy(req, res, baseUrl, targetPath) {
  try {
    const bodyChunks = [];
    req.on('data', c => bodyChunks.push(c));
    await new Promise(resolve => req.on('end', resolve));
    const body = Buffer.concat(bodyChunks);
    const url = new URL(targetPath, baseUrl);
    const upstreamReq = http.request(url, {
      method: req.method,
      headers: { ...req.headers, host: new URL(baseUrl).host },
      ...(body.length ? { 'Content-Length': String(body.length) } : {})
    }, upstreamRes => {
      const chunks = [];
      upstreamRes.on('data', c => chunks.push(c));
      upstreamRes.on('end', () => {
        const buf = Buffer.concat(chunks);
        res.writeHead(upstreamRes.statusCode, { ...upstreamRes.headers, 'Content-Length': String(buf.length) });
        res.end(buf);
      });
    });
    upstreamReq.on('error', () => sendJson(res, 502, { error: 'Upstream unavailable' }));
    if (body.length) upstreamReq.write(body);
    upstreamReq.end();
  } catch (e) {
    sendJson(res, 502, { error: 'Upstream unavailable' });
  }
}

async function handle(req, res) {
  const { url, method } = req;
  const pathname = url.split('?')[0];

  // Static API routes proxied to backend services
  if (pathname.startsWith('/auth/')) {
    return proxy(req, res, AUTH_URL, pathname);
  }
  if (pathname.startsWith('/sessions') || pathname === '/images') {
    return proxy(req, res, SESSION_URL, pathname);
  }
  if (pathname.startsWith('/stream')) {
    return proxy(req, res, STREAM_URL, pathname);
  }
  if (pathname.startsWith('/persistence')) {
    return proxy(req, res, PERSIST_URL, pathname);
  }

  // UI routes
  if (method === 'GET' && pathname === '/') {
    const authed = req.headers.cookie && req.headers.cookie.includes('session_id=');
    const body = authed
      ? `<div class="card"><h1>Welcome back</h1><p class="muted">Launch a desktop or application from your browser.</p>
        <div class="grid">${IMAGES.map(img => `
          <div class="tile">
            <h3>${img.name}</h3>
            <p>${img.type}</p>
            <button onclick="location.href='/launch?image=${img.id}'" ${authed ? '' : 'disabled'}>Launch ${img.name}</button>
          </div>`).join('')}</div>
      </div>`
      : `<div class="card"><h1>Welcome to ${BRANDING.app_name || 'AlphaBit Labs Streaming'}</h1>
        <p class="muted">Stream containerized desktops and apps to your browser.</p>
        <p>Please <a href="/login">log in</a> or <a href="/register">create an account</a> to get started.</p></div>`;
    return sendHtml(res, 200, htmlPage('Home', body));
  }

  if (method === 'GET' && pathname === '/login') {
    return sendHtml(res, 200, htmlPage('Login', `
      <div class="card">
        <h1>Log in</h1>
        <form id="loginForm">
          <label>Username</label><input type="text" name="username" required>
          <label>Password</label><input type="password" name="password" required>
          <button type="submit">Log in</button>
        </form>
        <div id="loginMsg" class="msg hidden"></div>
      </div>
      <script>
        document.getElementById('loginForm').onsubmit = async (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const r = await fetch('/auth/login', { method: 'POST', credentials: 'include', headers: {'Content-Type':'application/json'}, body: JSON.stringify({username: fd.get('username'), password: fd.get('password')}) });
          const msg = document.getElementById('loginMsg');
          if (r.ok) { location.href = '/'; } else { msg.className='msg error'; msg.hidden=false; msg.textContent = (await r.json()).error || 'Login failed'; }
        };
      </script>
    `));
  }

  if (method === 'GET' && pathname === '/register') {
    const openReg = config.auth?.open_registration ?? true;
    if (!openReg) {
      return sendHtml(res, 200, htmlPage('Registration closed', `<div class="card"><h1>Registration closed</h1><p>Open registration is disabled. Contact an administrator.</p></div>`));
    }
    return sendHtml(res, 200, htmlPage('Register', `
      <div class="card">
        <h1>Create an account</h1>
        <form id="regForm">
          <label>Username</label><input type="text" name="username" required>
          <label>Password</label><input type="password" name="password" required>
          <button type="submit">Register</button>
        </form>
        <div id="regMsg" class="msg hidden"></div>
      </div>
      <script>
        document.getElementById('regForm').onsubmit = async (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const r = await fetch('/auth/register', { method: 'POST', credentials: 'include', headers: {'Content-Type':'application/json'}, body: JSON.stringify({username: fd.get('username'), password: fd.get('password')}) });
          const msg = document.getElementById('regMsg');
          if (r.ok) { msg.className='msg success'; msg.hidden=false; msg.textContent='Account created. <a href="/login">Log in</a>.'; e.target.reset(); } else { msg.className='msg error'; msg.hidden=false; msg.textContent = (await r.json()).error || 'Registration failed'; }
        };
      </script>
    `));
  }

  if (method === 'GET' && pathname === '/logout') {
    res.writeHead(302, { 'Set-Cookie': 'session_id=; Path=/; Max-Age=0', Location: '/' });
    return res.end();
  }

  if (method === 'GET' && pathname === '/sessions') {
    try {
      const r = await fetch(`${SESSION_URL}/sessions`, { headers: { cookie: req.headers.cookie || '' } });
      const data = await r.json();
      const rows = (data.sessions || []).map(s => `
        <tr>
          <td>${s.imageName}</td>
          <td><span class="badge ${s.status}">${s.status}</span></td>
          <td>${s.vncPort}</td>
          <td><a href="/novnc?session=${s.id}" target="_blank">Open noVNC</a></td>
          <td><button class="danger" onclick="stopSession('${s.id}')">Stop</button></td>
        </tr>`).join('');
      return sendHtml(res, 200, htmlPage('Sessions', `
        <div class="card">
          <h1>Your Sessions</h1>
          <p class="muted">Manage your running desktop sessions.</p>
          ${rows ? `<table><thead><tr><th>Image</th><th>Status</th><th>VNC port</th><th>Stream</th><th>Action</th></tr></thead><tbody>${rows}</tbody></table>` : '<p>No active sessions.</p>'}
        </div>
      `));
    } catch (e) {
      return sendHtml(res, 500, htmlPage('Error', `<div class="card"><h1>Error</h1><p>${e.message}</p></div>`));
    }
  }

  if (method === 'GET' && pathname === '/launch') {
    const imageId = new URLSearchParams(url.split('?')[1] || '').get('image');
    const image = IMAGES.find(i => i.id === imageId);
    if (!image) return sendHtml(res, 404, htmlPage('Not found', '<div class="card"><h1>Image not found</h1></div>'));
    return sendHtml(res, 200, htmlPage('Launch', `
      <div class="card">
        <h1>Launch ${image.name}</h1>
        <p class="muted">This will start a containerized desktop session.</p>
        <button onclick="launchSession('${image.id}')" id="launchBtn">Launch session</button>
        <div id="launchMsg" class="msg hidden"></div>
      </div>
      <script>
        async function launchSession(imageId) {
          const btn = document.getElementById('launchBtn');
          const msg = document.getElementById('launchMsg');
          btn.disabled = true;
          try {
            const r = await fetch('/sessions', { method: 'POST', credentials: 'include', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ imageId }) });
            if (!r.ok) { const e = await r.json(); throw new Error(e.error || 'Launch failed'); }
            const s = await r.json();
            msg.className='msg success'; msg.hidden=false; msg.textContent='Session started — opening noVNC...';
            setTimeout(() => { window.open('/novnc?session=' + s.id, '_blank'); }, 800);
          } catch (e) { msg.className='msg error'; msg.hidden=false; msg.textContent = e.message; btn.disabled = false; }
        }
      </script>
    `));
  }

  if (method === 'GET' && pathname === '/novnc') {
    const sessionId = new URLSearchParams(url.split('?')[1] || '').get('session');
    return sendHtml(res, 200, htmlPage('Desktop', `
      <div class="card" style="padding:0;">
        <iframe src="${STREAM_URL.replace('http://','http://')}/stream/connect?sessionId=${sessionId}" style="width:100%;height:700px;border:0;"></iframe>
      </div>
    `));
  }

  sendHtml(res, 404, htmlPage('Not found', '<div class="card"><h1>Not found</h1></div>'));
}

const server = http.createServer(handle);
server.listen(GATEWAY_PORT, '0.0.0.0', () => {
  console.log(`Gateway listening on :${GATEWAY_PORT}`);
});
