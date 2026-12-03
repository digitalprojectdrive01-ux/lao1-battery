// LA-01 battery experience — dev / reference server (Node >= 18, no dependencies).
// Serves the static experience and the API in server/core.js (same code as the Vercel function).
// State: in memory by default; set UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN to use Redis.

import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApi, errorBody } from './core.js';
import { storeFromEnv } from './store.js';
import { loadData } from './load.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT || 8080);
const store = storeFromEnv();
const handle = createApi({ store, ...loadData(ROOT), classroom: true }); // one process: rooms work even in memory

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.md': 'text/plain; charset=utf-8' };

function send(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(body));
}
async function readBody(req) {
  let s = ''; for await (const c of req) { s += c; if (s.length > 1e5) throw Object.assign(new Error('too large'), { status: 413, code: 'TOO_LARGE' }); }
  if (!s) return {};
  try { return JSON.parse(s); } catch { throw Object.assign(new Error('bad json'), { status: 400, code: 'BAD_JSON' }); }
}

async function serveStatic(req, res, url) {
  let p = decodeURIComponent(url.pathname);
  if (p === '/') { res.writeHead(302, { location: '/shell/' }); return res.end(); }
  if (p.startsWith('/server/') || p.startsWith('/api/') || p.endsWith('.practice.json')) { res.writeHead(404); return res.end('not found'); } // never serve answers when the server can grade
  if (p.endsWith('/')) p += 'index.html';
  const file = path.join(ROOT, path.normalize(p));
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  try {
    const st = await stat(file);
    if (!st.isFile()) throw new Error();
    res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' });
    res.end(await readFile(file));
  } catch { res.writeHead(404, { 'content-type': 'text/plain' }); res.end('not found'); }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname.startsWith('/api/')) {
      const body = req.method === 'POST' ? await readBody(req) : {};
      const r = await handle({ method: req.method, path: url.pathname, query: url.searchParams, body });
      return send(res, r.status, r.body);
    }
    return await serveStatic(req, res, url);
  } catch (e) {
    const r = errorBody(e); send(res, r.status, r.body);
  }
});

server.listen(PORT, () => {
  console.log(`LA-01 battery experience: http://localhost:${PORT}/  (store: ${store.kind})`);
  console.log(`  Tự học (độc lập):   http://localhost:${PORT}/exp/la01/`);
  console.log(`  Shell Lean Academy:  http://localhost:${PORT}/shell/`);
});
