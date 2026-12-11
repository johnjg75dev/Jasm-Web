const http = require('http');
const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

const CONFIG_PATH = process.env.PLATFORM_CONFIG || './config.yaml';
let config = {};
try { config = yaml.load(fs.readFileSync(CONFIG_PATH, 'utf8')); } catch (e) {
  console.warn('Persistence: could not load config:', e.message);
}

function validateConfig() {
  const errors = [];
  if (!config.persistence || !config.persistence.base_path) errors.push('persistence.base_path is required');
  if (errors.length > 0) {
    console.error('Persistence: invalid config:', errors.join(', '));
    process.exit(1);
  }
}

validateConfig();

const PERSIST_PORT = 3004;
const BASE_PATH = config.persistence?.base_path || '/var/lib/platform/volumes';

// In-memory volume registry: username -> { username, path, createdAt }
const volumes = new Map();

function isSafeUsername(username) {
  return /^[a-z0-9_-]+$/.test(username);
}

function volumePath(username) {
  return path.join(BASE_PATH, username);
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

function requireAuth(req) {
  const cookie = req.headers.cookie || '';
  const match = cookie.match(/session_id=([^;]+)/);
  if (!match) return null;
  return match[1];
}

async function ensureVolume(username) {
  if (!isSafeUsername(username)) throw new Error('Invalid username');
  const vp = volumePath(username);
  if (!fs.existsSync(vp)) fs.mkdirSync(vp, { recursive: true });
  if (!volumes.has(username)) {
    volumes.set(username, { username, path: vp, createdAt: new Date().toISOString() });
  }
  return volumes.get(username);
}

async function handle(req, res) {
  const { url, method } = req;

  if (method === 'POST' && url === '/persistence/volume') {
    const sessionCookie = requireAuth(req);
    if (!sessionCookie) return sendJson(res, 401, { error: 'Not authenticated' });
    const body = await parseBody(req).catch(() => ({}));
    const { username } = body;
    if (!username) return sendJson(res, 400, { error: 'username is required' });
    try {
      const vol = await ensureVolume(username);
      return sendJson(res, 201, { username: vol.username, path: vol.path, createdAt: vol.createdAt });
    } catch (e) {
      return sendJson(res, 400, { error: e.message });
    }
  }

  if (method === 'GET' && url.startsWith('/persistence/volume/')) {
    const sessionCookie = requireAuth(req);
    if (!sessionCookie) return sendJson(res, 401, { error: 'Not authenticated' });
    const username = url.split('/')[3];
    if (!isSafeUsername(username)) return sendJson(res, 400, { error: 'Invalid username' });
    const vp = volumePath(username);
    if (!fs.existsSync(vp)) return sendJson(res, 404, { error: 'Volume not found' });
    return sendJson(res, 200, { username, path: vp });
  }

  if (method === 'GET' && url === '/health') {
    return sendJson(res, 200, { status: 'ok' });
  }

  sendJson(res, 404, { error: 'Not found' });
}

const server = http.createServer(handle);
server.listen(PERSIST_PORT, '0.0.0.0', () => {
  console.log(`Persistence service listening on :${PERSIST_PORT}`);
});
