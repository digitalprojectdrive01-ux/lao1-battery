// API (server/core.js) on both stores, and the Vercel function wrapper (api/index.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createApi } from '../server/core.js';
import { memoryStore, redisStore } from '../server/store.js';
import { loadData } from '../server/load.js';

const ROOT = new URL('..', import.meta.url).pathname;
const DATA = loadData(ROOT);
const key = (q) => Object.fromEntries(q.questions.map(x => [x.id, x.answer]));

// A fake Upstash REST endpoint backed by the memory store, to exercise redisStore's wire format.
function fakeUpstash() {
  const mem = memoryStore();
  let calls = 0;
  const fetchImpl = async (url, init) => {
    calls++;
    assert.equal(init.headers.authorization, 'Bearer T0K');
    const [cmd, ...a] = JSON.parse(init.body);
    let result;
    switch (cmd) {
      case 'GET': result = await mem.get(a[0]); break;
      case 'SET': {
        const nx = a.includes('NX'); const ex = a.includes('EX') ? Number(a[a.indexOf('EX') + 1]) : 0;
        result = nx ? ((await mem.setnx(a[0], a[1], ex)) ? 'OK' : null) : (await mem.set(a[0], a[1], ex), 'OK'); break;
      }
      case 'INCR': result = await mem.incr(a[0]); break;
      case 'EXPIRE': result = 1; break;
      case 'RPUSH': result = await mem.rpush(a[0], a[1]); break;
      case 'LRANGE': result = await mem.lrange(a[0], Number(a[1]), Number(a[2])); break;
      case 'HSET': await mem.hset(a[0], a[1], a[2]); result = 1; break;
      case 'HGET': result = await mem.hget(a[0], a[1]); break;
      case 'HGETALL': result = Object.entries(await mem.hgetall(a[0])).flat(); break;
      case 'HLEN': result = await mem.hlen(a[0]); break;
      default: return { ok: false, status: 400, json: async () => ({ error: 'unknown ' + cmd }) };
    }
    return { ok: true, status: 200, json: async () => ({ result }) };
  };
  return { store: redisStore({ url: 'https://fake.upstash.io', token: 'T0K', fetchImpl }), calls: () => calls };
}

for (const [name, mk] of [['memory', () => ({ store: memoryStore() })], ['redis (Upstash REST)', fakeUpstash]]) {
  test(`${name}: health, quiz in EN without answers, grading and attempt limit`, async () => {
    const { store } = mk();
    const api = createApi({ store, ...DATA, classroom: true });
    const call = (method, path, body = {}, q = '') => api({ method, path, query: new URLSearchParams(q), body });
    assert.deepEqual((await call('GET', '/api/la01/health')).body.ok, true);
    const pub = (await call('GET', '/api/la01/quiz', {}, 'part=theory&lang=en')).body;
    assert.equal(pub.lang, 'en'); assert.ok(pub.questions.every(x => x.answer === undefined));
    const k = key(DATA.quizzes.theory);
    const r1 = (await call('POST', '/api/la01/quiz/grade', { part: 'theory', answers: k, learner: 'HV01', lang: 'en' })).body;
    assert.equal(r1.passed, true); assert.equal(r1.attempt, 1); assert.equal(r1.assurance, 'E1');
    await call('POST', '/api/la01/quiz/grade', { part: 'theory', answers: {}, learner: 'HV01' });
    await call('POST', '/api/la01/quiz/grade', { part: 'theory', answers: {}, learner: 'HV01' });
    await assert.rejects(call('POST', '/api/la01/quiz/grade', { part: 'theory', answers: k, learner: 'HV01', lang: 'en' }), (e) => e.status === 409 && /No attempts/.test(e.message));
    const ev = (await call('GET', '/api/experiences/events')).body.events;
    assert.equal(ev.filter(e => e.event === 'quiz.graded').length, 3);
  });

  test(`${name}: classroom — create, join, rejoin keeps token, captain sees learner and answers`, async () => {
    const { store } = mk();
    const api = createApi({ store, ...DATA, classroom: true });
    const call = (method, path, body = {}, q = '') => api({ method, path, query: new URLSearchParams(q), body });
    const { code, captainToken } = (await call('POST', '/api/la01/rooms', { captainName: 'Trainer' })).body;
    assert.match(code, /^LA[A-Z]-\d{2}$/);
    const j1 = (await call('POST', `/api/la01/rooms/${code}/join`, { memberId: 'hv01', name: 'An' })).body;
    const j2 = (await call('POST', `/api/la01/rooms/${code}/join`, { memberId: 'HV01' })).body;
    assert.equal(j1.learnerToken, j2.learnerToken, 'rejoin with the same member ID keeps the seat');
    await call('POST', `/api/la01/rooms/${code}/progress`, { learnerToken: j1.learnerToken, step: 't-value', answer: { id: 't-intro.check', choice: 'B', ok: true } });
    await call('GET', `/api/la01/rooms/${code}`, {}, `token=${j1.learnerToken}`);
    await assert.rejects(call('POST', `/api/la01/rooms/${code}/step`, { captainToken: 'nope', step: 't-value' }), (e) => e.status === 403);
    await call('POST', `/api/la01/rooms/${code}/step`, { captainToken, step: 't-value' });
    const view = (await call('GET', `/api/la01/rooms/${code}`, {}, `token=${captainToken}`)).body;
    assert.equal(view.step, 't-value');
    assert.equal(view.learners.length, 1); assert.equal(view.learners[0].memberId, 'HV01'); assert.equal(view.learners[0].online, true);
    assert.equal(view.stats['t-intro.check'].ok, 1);
    const lv = (await call('GET', `/api/la01/rooms/${code}`, {}, `token=${j1.learnerToken}`)).body;
    assert.equal(lv.learners, undefined, 'learners never see other learners');
    await assert.rejects(call('POST', '/api/la01/rooms/LAZ-00/join', { memberId: 'HV02' }), (e) => e.status === 404);
  });
}

test('classroom switched off without shared storage: health says so, rooms answer 503', async () => {
  const api = createApi({ store: memoryStore(), ...DATA, classroom: false });
  const h = (await api({ method: 'GET', path: '/api/la01/health', query: new URLSearchParams() })).body;
  assert.equal(h.classroom, false);
  await assert.rejects(api({ method: 'POST', path: '/api/la01/rooms', query: new URLSearchParams(), body: {} }), (e) => e.status === 503 && e.code === 'CLASSROOM_OFF');
});

test('Vercel function: rewritten path, JSON body (object or string), errors as JSON', async () => {
  delete process.env.UPSTASH_REDIS_REST_URL; delete process.env.KV_REST_API_URL;
  const { default: handler } = await import('../api/index.js');
  const run = (method, url, body) => new Promise((resolve) => {
    const res = { headers: {}, code: 0, setHeader(k, v) { this.headers[k] = v; }, status(c) { this.code = c; return this; }, json(b) { resolve({ status: this.code, body: b, headers: this.headers }); } };
    handler({ method, url, body }, res);
  });
  const h = await run('GET', '/api/index?__path=la01/health');
  assert.equal(h.status, 200); assert.equal(h.body.classroom, false, 'no Redis env → class mode off'); assert.equal(h.headers['cache-control'], 'no-store');
  const q = await run('GET', '/api/index?__path=la01/quiz&part=final&lang=en');
  assert.equal(q.body.lang, 'en'); assert.ok(q.body.questions.every(x => x.answer === undefined));
  const g = await run('POST', '/api/index?__path=la01/quiz/grade', JSON.stringify({ part: 'final', answers: key(DATA.quizzes.final), learner: 'V1' }));
  assert.equal(g.body.passed, true);
  const bad = await run('POST', '/api/index?__path=la01/quiz/grade', '{oops');
  assert.equal(bad.status, 400);
  const nf = await run('GET', '/api/index?__path=nope');
  assert.equal(nf.status, 404); assert.equal(nf.body.error, 'NOT_FOUND');
});

test('Vercel build publishes no answer keys', async () => {
  const { execFileSync } = await import('node:child_process');
  execFileSync('node', ['scripts/build-vercel.js'], { cwd: ROOT });
  const { readdirSync, statSync } = await import('node:fs');
  const walk = (d) => readdirSync(d).flatMap(f => { const p = d + '/' + f; return statSync(p).isDirectory() ? walk(p) : [p]; });
  const files = walk(ROOT + 'public');
  assert.ok(files.some(f => f.endsWith('/exp/la01/index.html')));
  assert.equal(files.filter(f => f.endsWith('.practice.json') || f.includes('/server/')).length, 0);
  for (const f of files.filter(f => f.endsWith('.json'))) assert.ok(!/"answer"\s*:/.test(readFileSync(f, 'utf8')), f);
  const v = JSON.parse(readFileSync(ROOT + 'vercel.json', 'utf8'));
  assert.equal(v.outputDirectory, 'public');
});
