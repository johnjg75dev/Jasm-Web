const http = require('http');
const fs = require('fs');
const yaml = require('js-yaml');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const CONFIG_PATH = process.env.PLATFORM_CONFIG || './config.yaml';
let config = {};
try { config = yaml.load(fs.readFileSync(CONFIG_PATH, 'utf8')); } catch (e) {
  console.warn('Auth: could not load config, using defaults:', e.message);
}

function validateConfig() {
  const errors = [];
  if (!config.auth || !config.auth.mode) errors.push('auth.mode is required');
  if (errors.length > 0) {
    console.error('Auth: invalid config:', errors.join(', '));
    process.exit(1);
  }
}

validateConfig();

const AUTH_PORT = 3001;
const OPEN_REGISTRATION = config.auth?.open_registration ?? true;
const DEFAULT_ROLE = config.auth?.default_role ?? 'user';

// In-memory user store keyed by username
const users = new Map();
// sessionId -> { userId, username }
const sessions = new Map();

function hashPassword(password) {
  return bcrypt.hashSync(password, 10);
}

function verifyPassword(password, hash) {
  return bcrypt.compareSync(password, hash);
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try { resolve(body ? JSON.parse(body) : {}); }
      catch (e) { reject(new Error('Invalid JSON')); }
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
  const session = sessions.get(match[1]);
  return session || null;
}

async function handle(req, res) {
  const { url, method } = req;

  if (method === 'POST' && url === '/auth/register') {
    if (!OPEN_REGISTRATION) {
      return sendJson(res, 403, { error: 'Open registration is disabled' });
    }
    const body = await parseBody(req).catch(() => ({}));
    const { username, password } = body;
    if (!username || !password) {
      return sendJson(res, 400, { error: 'username and password are required' });
    }
    if (users.has(username)) {
      return sendJson(res, 409, { error: 'Username already exists' });
    }
    const userId = uuidv4();
    users.set(username, { id: userId, username, password_hash: hashPassword(password), role: DEFAULT_ROLE, created_at: new Date().toISOString() });
    return sendJson(res, 201, { id: userId, username, role: DEFAULT_ROLE });
  }

  if (method === 'POST' && url === '/auth/login') {
    const body = await parseBody(req).catch(() => ({}));
    const { username, password } = body;
    if (!username || !password) {
      return sendJson(res, 400, { error: 'username and password are required' });
    }
    const user = users.get(username);
    if (!user || !verifyPassword(password, user.password_hash)) {
      return sendJson(res, 401, { error: 'Invalid credentials' });
    }
    const sessionId = uuidv4();
    sessions.set(sessionId, { userId: user.id, username: user.username });
    res.writeHead(200, {
      'Content-Type': 'application/json',
      'Set-Cookie': `session_id=${sessionId}; Path=/; HttpOnly; SameSite=Lax`
    });
    return res.end(JSON.stringify({ id: user.id, username: user.username, role: user.role }));
  }

  if (method === 'POST' && url === '/auth/logout') {
    const session = requireAuth(req);
    if (session) sessions.delete(req.headers.cookie?.match(/session_id=([^;]+)/)?.[1]);
    res.writeHead(200, { 'Set-Cookie': 'session_id=; Path=/; Max-Age=0' });
    return res.end(JSON.stringify({ ok: true }));
  }

  if (method === 'GET' && url === '/auth/me') {
    const session = requireAuth(req);
    if (!session) return sendJson(res, 401, { error: 'Not authenticated' });
    const user = users.get(session.username);
    if (!user) return sendJson(res, 401, { error: 'Not authenticated' });
    return sendJson(res, 200, { id: user.id, username: user.username, role: user.role });
  }

  if (method === 'GET' && url === '/auth/health') {
    return sendJson(res, 200, { status: 'ok' });
  }

  sendJson(res, 404, { error: 'Not found' });
}

const server = http.createServer(handle);
server.listen(AUTH_PORT, '0.0.0.0', () => {
  console.log(`Auth service listening on :${AUTH_PORT}`);
});
