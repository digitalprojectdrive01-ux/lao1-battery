// Vercel Function: every /api/* request is rewritten here (see vercel.json) and handled by server/core.js.
// Storage: Upstash Redis when its env vars are set (needed for class mode and reliable attempt limits);
// without it, self-study + server-graded quizzes still work, and class mode is switched off.
import path from 'node:path';
import { createApi, errorBody } from '../server/core.js';
import { storeFromEnv } from '../server/store.js';
import { loadData } from '../server/load.js';

const store = storeFromEnv();
const handle = createApi({ store, ...loadData(process.cwd()), classroom: store.kind === 'redis' });

export default async function handler(req, res) {
  const url = new URL(req.url, 'http://x');
  // vercel.json rewrites /api/<rest> → /api/index?__path=<rest>
  const rest = url.searchParams.get('__path');
  url.searchParams.delete('__path');
  const p = rest != null ? '/api/' + rest.replace(/^\/+/, '') : url.pathname;
  let body = {};
  if (req.method === 'POST') {
    body = req.body;
    if (typeof body === 'string') { try { body = JSON.parse(body || '{}'); } catch { body = null; } }
    if (!body || typeof body !== 'object') return res.status(400).json({ error: 'BAD_JSON', message: 'bad json' });
  }
  try {
    const r = await handle({ method: req.method, path: p, query: url.searchParams, body });
    res.setHeader('cache-control', 'no-store');
    return res.status(r.status).json(r.body);
  } catch (e) {
    const r = errorBody(e);
    res.setHeader('cache-control', 'no-store');
    return res.status(r.status).json(r.body);
  }
}
