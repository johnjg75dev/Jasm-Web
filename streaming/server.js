const http = require('http');
const fs = require('fs');
const yaml = require('js-yaml');

const CONFIG_PATH = process.env.PLATFORM_CONFIG || './config.yaml';
let config = {};
try { config = yaml.load(fs.readFileSync(CONFIG_PATH, 'utf8')); } catch (e) {
  console.warn('Streaming: could not load config:', e.message);
}

function validateConfig() {
  const errors = [];
  if (!config.images || !Array.isArray(config.images) || config.images.length === 0) errors.push('images is required and must be a non-empty array');
  if (errors.length > 0) {
    console.error('Streaming: invalid config:', errors.join(', '));
    process.exit(1);
  }
}

validateConfig();

const STREAM_PORT = 3003;

// sessionId -> { vncPort, novncPort } populated by session manager via POST /stream/register
const streams = new Map();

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

async function handle(req, res) {
  const { url, method } = req;
  const pathname = url.split('?')[0];
  const query = new URLSearchParams(url.split('?')[1] || '');

  if (method === 'POST' && pathname === '/stream/connect') {
    const sessionCookie = requireAuth(req);
    if (!sessionCookie) return sendJson(res, 401, { error: 'Not authenticated' });
    const body = await readBody(req).catch(() => ({}));
    const { sessionId } = body || {};
    if (!sessionId) return sendJson(res, 400, { error: 'sessionId is required' });
    const stream = streams.get(sessionId);
    if (!stream) return sendJson(res, 404, { error: 'Stream not found' });
    return sendJson(res, 200, {
      sessionId,
      novncUrl: `http://localhost:${stream.novncPort}`,
      vncPort: stream.vncPort,
      novncPort: stream.novncPort
    });
  }

  if (method === 'GET' && pathname === '/stream/connect') {
    const sessionCookie = requireAuth(req);
    if (!sessionCookie) return sendJson(res, 401, { error: 'Not authenticated' });
    const sessionId = query.get('sessionId');
    if (!sessionId) return sendJson(res, 400, { error: 'sessionId is required' });
    const stream = streams.get(sessionId);
    if (!stream) return sendJson(res, 404, { error: 'Stream not found' });
    return sendJson(res, 200, {
      sessionId,
      novncUrl: `http://localhost:${stream.novncPort}`,
      vncPort: stream.vncPort,
      novncPort: stream.novncPort
    });
  }

  if (method === 'POST' && pathname === '/stream/register') {
    const sessionCookie = requireAuth(req);
    if (!sessionCookie) return sendJson(res, 401, { error: 'Not authenticated' });
    const body = await readBody(req).catch(() => ({}));
    const { sessionId, vncPort, novncPort } = body || {};
    if (!sessionId) return sendJson(res, 400, { error: 'sessionId is required' });
    if (!vncPort || !novncPort) return sendJson(res, 400, { error: 'vncPort and novncPort are required' });
    streams.set(sessionId, { vncPort, novncPort });
    return sendJson(res, 201, { sessionId, vncPort, novncPort });
  }

  if (method === 'DELETE' && pathname === '/stream/register') {
    const sessionCookie = requireAuth(req);
    if (!sessionCookie) return sendJson(res, 401, { error: 'Not authenticated' });
    const body = await readBody(req).catch(() => ({}));
    const { sessionId } = body || {};
    if (!sessionId) return sendJson(res, 400, { error: 'sessionId is required' });
    streams.delete(sessionId);
    return sendJson(res, 200, { ok: true });
  }

  if (method === 'GET' && url === '/health') {
    return sendJson(res, 200, { status: 'ok' });
  }

  sendJson(res, 404, { error: 'Not found' });
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => resolve(body ? JSON.parse(body) : {}));
    req.on('error', reject);
  });
}

module.exports = { streams };

const server = http.createServer(handle);
server.listen(STREAM_PORT, '0.0.0.0', () => {
  console.log(`Streaming service listening on :${STREAM_PORT}`);
});
