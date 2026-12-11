const http = require('http');
const fs = require('fs');
const yaml = require('js-yaml');
const { v4: uuidv4 } = require('uuid');

const CONFIG_PATH = process.env.PLATFORM_CONFIG || './config.yaml';
let config = {};
try { config = yaml.load(fs.readFileSync(CONFIG_PATH, 'utf8')); } catch (e) {
  console.warn('Session manager: could not load config:', e.message);
}

function validateConfig() {
  const errors = [];
  if (!config.auth || !config.auth.mode) errors.push('auth.mode is required');
  if (!config.images || !Array.isArray(config.images) || config.images.length === 0) errors.push('images is required and must be a non-empty array');
  if (errors.length > 0) {
    console.error('Session manager: invalid config:', errors.join(', '));
    process.exit(1);
  }
}

validateConfig();

const SESSION_PORT = 3002;
const AUTH_URL = 'http://localhost:3001';
const PERSIST_URL = 'http://localhost:3004';
const STREAM_URL = 'http://localhost:3003';
const images = (config.images || []).map(img => ({ ...img }));

const sessions = new Map();

function findImage(imageId) {
  return images.find(img => img.id === imageId);
}

function assignPorts(image) {
  const used = Array.from(sessions.values()).map(s => s.vncPort);
  let vncPort = image.vnc_port || 5900;
  while (used.includes(vncPort)) vncPort += 1;
  let novncPort = image.novnc_port || 6080;
  while (used.includes(novncPort)) novncPort += 1;
  return { vncPort, novncPort };
}

async function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try { resolve(body ? JSON.parse(body) : {}); } catch (e) { reject(new Error('Invalid JSON')); }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) });
  res.end(body);
}

async function requireAuth(req) {
  const cookie = req.headers.cookie || '';
  const match = cookie.match(/session_id=([^;]+)/);
  if (!match) return null;
  try {
    const res = await fetch(`${AUTH_URL}/auth/me`, {
      headers: { Cookie: `session_id=${match[1]}` }
    });
    if (!res.ok) return null;
    const user = await res.json();
    return { userId: user.id, username: user.username, cookie: `session_id=${match[1]}` };
  } catch (e) {
    return null;
  }
}

async function fetchJson(url, opts = {}) {
  const res = await fetch(url, opts);
  if (!res.ok) throw new Error(`Upstream ${url} returned ${res.status}`);
  return res.json();
}

async function provisionVolume(username, cookie) {
  try {
    return await fetchJson(`${PERSIST_URL}/persistence/volume`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
      body: JSON.stringify({ username })
    });
  } catch (e) {
    console.warn(`Session manager: persistence volume provisioning failed for ${username}:`, e.message);
    return null;
  }
}

async function registerStream(sessionId, vncPort, novncPort, cookie) {
  try {
    return await fetchJson(`${STREAM_URL}/stream/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
      body: JSON.stringify({ sessionId, vncPort, novncPort })
    });
  } catch (e) {
    console.warn(`Session manager: stream registration failed for ${sessionId}:`, e.message);
    return null;
  }
}

async function unregisterStream(sessionId, cookie) {
  try {
    await fetch(`${STREAM_URL}/stream/register`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
      body: JSON.stringify({ sessionId })
    });
  } catch (e) { /* ignore */ }
}

async function handle(req, res) {
  const { url, method } = req;

  if (method === 'POST' && url === '/sessions') {
    const auth = await requireAuth(req);
    if (!auth) return sendJson(res, 401, { error: 'Not authenticated' });
    const body = await parseBody(req).catch(() => ({}));
    const { imageId, username } = body;
    if (!imageId) return sendJson(res, 400, { error: 'imageId is required' });
    const image = findImage(imageId);
    if (!image) return sendJson(res, 404, { error: 'Image not found' });

    const sessionId = uuidv4();
    const { vncPort, novncPort } = assignPorts(image);
    const containerId = `container-${uuidv4()}`;

    const volume = await provisionVolume(auth.username, auth.cookie);
    await registerStream(sessionId, vncPort, novncPort, auth.cookie);

    const session = {
      id: sessionId,
      userId: auth.userId,
      username: auth.username,
      imageId: image.id,
      imageName: image.name,
      status: 'running',
      vncPort,
      novncPort,
      containerId,
      volume: volume ? volume.path : null,
      createdAt: new Date().toISOString()
    };
    sessions.set(sessionId, session);
    return sendJson(res, 201, session);
  }

  if (method === 'GET' && url === '/sessions') {
    const auth = await requireAuth(req);
    if (!auth) return sendJson(res, 401, { error: 'Not authenticated' });
    const list = Array.from(sessions.values()).filter(s => s.userId === auth.userId);
    return sendJson(res, 200, { sessions: list });
  }

  if (method === 'GET' && url.startsWith('/sessions/')) {
    const auth = await requireAuth(req);
    if (!auth) return sendJson(res, 401, { error: 'Not authenticated' });
    const id = url.split('/')[2];
    const session = sessions.get(id);
    if (!session) return sendJson(res, 404, { error: 'Session not found' });
    if (session.userId !== auth.userId) return sendJson(res, 403, { error: 'Forbidden' });
    return sendJson(res, 200, session);
  }

  if (method === 'DELETE' && url.startsWith('/sessions/')) {
    const auth = await requireAuth(req);
    if (!auth) return sendJson(res, 401, { error: 'Not authenticated' });
    const id = url.split('/')[2];
    const session = sessions.get(id);
    if (!session) return sendJson(res, 404, { error: 'Session not found' });
    if (session.userId !== auth.userId) return sendJson(res, 403, { error: 'Forbidden' });
    await unregisterStream(id, auth.cookie);
    sessions.delete(id);
    return sendJson(res, 200, { ok: true });
  }

  if (method === 'GET' && url === '/images') {
    return sendJson(res, 200, { images });
  }

  if (method === 'GET' && url === '/health') {
    return sendJson(res, 200, { status: 'ok' });
  }

  sendJson(res, 404, { error: 'Not found' });
}

const server = http.createServer(handle);
server.listen(SESSION_PORT, '0.0.0.0', () => {
  console.log(`Session manager listening on :${SESSION_PORT}`);
});
