// Key-value store used by the LA-01 API.
//  * memoryStore(): one Node process (dev server, tests). Lost on restart.
//  * redisStore(): Upstash Redis over its REST API (Vercel Marketplace "Upstash for Redis").
//    Works on serverless hosts where each request may run in a different instance.
// Both expose the same async commands, a small subset of Redis.

export function memoryStore() {
  const kv = new Map();      // key -> { v, exp }
  const alive = (k) => { const e = kv.get(k); if (e && e.exp && e.exp < Date.now()) { kv.delete(k); return null; } return e || null; };
  return {
    kind: 'memory',
    async get(k) { return alive(k)?.v ?? null; },
    async set(k, v, ex) { kv.set(k, { v: String(v), exp: ex ? Date.now() + ex * 1000 : 0 }); },
    async setnx(k, v, ex) { if (alive(k)) return false; await this.set(k, v, ex); return true; },
    async incr(k, ex) { const e = alive(k); const n = Number(e?.v || 0) + 1; kv.set(k, { v: String(n), exp: e?.exp || (ex ? Date.now() + ex * 1000 : 0) }); return n; },
    async rpush(k, v) { const e = alive(k) || { v: [], exp: 0 }; e.v = Array.isArray(e.v) ? e.v : []; e.v.push(String(v)); kv.set(k, e); return e.v.length; },
    async lrange(k, a, b) { const l = alive(k)?.v || []; return l.slice(a, b === -1 ? undefined : b + 1); },
    async hset(k, f, v, ex) { const e = alive(k) || { v: {}, exp: ex ? Date.now() + ex * 1000 : 0 }; e.v[f] = String(v); kv.set(k, e); },
    async hget(k, f) { return alive(k)?.v?.[f] ?? null; },
    async hgetall(k) { return { ...(alive(k)?.v || {}) }; },
    async hlen(k) { return Object.keys(alive(k)?.v || {}).length; },
  };
}

export function redisStore({ url, token, fetchImpl = fetch }) {
  const call = async (...cmd) => {
    const r = await fetchImpl(url.replace(/\/$/, ''), { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify(cmd) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || d.error) throw Object.assign(new Error('store: ' + (d.error || r.status)), { status: 503 });
    return d.result;
  };
  return {
    kind: 'redis',
    get: (k) => call('GET', k),
    set: (k, v, ex) => (ex ? call('SET', k, String(v), 'EX', ex) : call('SET', k, String(v))),
    setnx: async (k, v, ex) => (await call('SET', k, String(v), 'NX', 'EX', ex || 86400)) === 'OK',
    incr: async (k, ex) => { const n = await call('INCR', k); if (n === 1 && ex) await call('EXPIRE', k, ex); return n; },
    rpush: (k, v) => call('RPUSH', k, String(v)),
    lrange: (k, a, b) => call('LRANGE', k, a, b),
    hset: async (k, f, v, ex) => { await call('HSET', k, f, String(v)); if (ex) await call('EXPIRE', k, ex); },
    hget: (k, f) => call('HGET', k, f),
    hgetall: async (k) => { const a = (await call('HGETALL', k)) || []; if (!Array.isArray(a)) return a; const o = {}; for (let i = 0; i < a.length; i += 2) o[a[i]] = a[i + 1]; return o; },
    hlen: (k) => call('HLEN', k),
  };
}

/** Upstash env names: set by the Vercel Marketplace integration (KV_*) or by Upstash directly (UPSTASH_*). */
export function storeFromEnv(env = process.env) {
  const url = env.UPSTASH_REDIS_REST_URL || env.KV_REST_API_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN || env.KV_REST_API_TOKEN;
  return url && token ? redisStore({ url, token }) : memoryStore();
}
