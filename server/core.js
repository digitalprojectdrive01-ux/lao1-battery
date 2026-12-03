// LA-01 API, shared by the dev server (server/dev-server.js) and Vercel (api/index.js).
//   * Experience contract v1: launch-context + callback (E0 events)
//   * Quizzes served without answers and graded on the server (E1), max attempts per learner
//   * Classroom rooms: captain creates a code, learners join, everyone follows the captain (polling)
// All state goes through `store` (see store.js), so the same code runs in one process or serverless.

import { randomBytes, randomUUID } from 'node:crypto';
import { gradeQuiz, publicQuiz, normLang } from '../exp/la01/js/grade.js';

const H4 = 4 * 3600, H12 = 12 * 3600, D30 = 30 * 86400;
const token = () => randomBytes(12).toString('base64url');
const now = () => Date.now();
export const err = (status, code, message) => Object.assign(new Error(message || code), { status, code });

/**
 * @param {object} o
 * @param {object} o.store      memoryStore() or redisStore()
 * @param {object} o.quizzes    { final, theory } quiz JSON (with answers, server-side only)
 * @param {object} o.manifest   experience manifest
 * @param {string[]} o.steps    valid step ids
 * @param {boolean} o.classroom whether rooms are allowed (needs shared state)
 */
export function createApi({ store, quizzes, manifest, steps, classroom = true }) {
  const J = (s) => (s ? JSON.parse(s) : null);
  const S = JSON.stringify;

  function validatePayload(event, payload) {
    const spec = manifest.events.find(e => e.event === event);
    if (!spec) throw err(422, 'VALIDATION_ERROR', 'unknown event ' + event);
    for (const [k, v] of Object.entries(payload || {})) {
      const max = manifest.max_values[`${event}.${k}`];
      if (typeof v === 'number' && (v < 0 || (max !== undefined && v > max) || !Number.isFinite(v)))
        throw err(422, 'VALIDATION_ERROR', `${event}.${k} out of range`);
    }
  }
  async function pushEvent(e) {
    const seq = await store.incr('ev:seq');
    const full = { seq, ...e, at: new Date().toISOString() };
    await store.rpush('ev:list', S(full));
    return full;
  }
  const quizOf = (part) => { const q = quizzes[part || 'final']; if (!q) throw err(404, 'NOT_FOUND', 'unknown quiz part'); return q; };

  async function newRoomCode() {
    const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    for (let i = 0; i < 20; i++) {
      const c = 'LA' + A[Math.floor(Math.random() * A.length)] + '-' + String(Math.floor(10 + Math.random() * 89));
      if (await store.setnx(`room:${c}`, '{}', H12)) return c;
    }
    throw err(503, 'BUSY', 'no free class code');
  }
  const loadRoom = async (code) => { const r = J(await store.get(`room:${code}`)); if (!r?.code) throw err(404, 'NOT_FOUND', 'class code not found'); return r; };
  const saveRoom = (r) => store.set(`room:${r.code}`, S(r), H12);

  /** req: { method, path, query: URLSearchParams, body: object } → { status, body } */
  return async function handle({ method: m, path: p, query, body: b = {} }) {
    const ok = (body) => ({ status: 200, body });

    if (m === 'GET' && p === '/api/la01/health') return ok({ ok: true, classroom, store: store.kind });

    // --- Experience contract v1 ---
    if (m === 'POST' && p === '/api/experiences/launch-context') {
      if (b.experience_code !== manifest.code) throw err(404, 'NOT_FOUND', 'experience not in manifest');
      const learner = String(b.learner || '').trim().slice(0, 40);
      if (!learner) throw err(422, 'VALIDATION_ERROR', 'learner required');
      const session_id = randomUUID();
      const s = { learner, code: manifest.code, version: manifest.version, nonce: token(), expiresAt: now() + H4 * 1000, status: 'ISSUED', startedAt: now() };
      await store.set(`sess:${session_id}`, S(s), H4);
      return ok({ session_id, nonce: s.nonce, expires_at: new Date(s.expiresAt).toISOString(), launch_url: manifest.launch_url });
    }
    if (m === 'POST' && p === '/api/experiences/callback') {
      const s = J(await store.get(`sess:${b.session_id}`));
      if (!s) throw err(404, 'NOT_FOUND', 'unknown session');
      if (s.expiresAt < now()) throw err(409, 'STATE_CONFLICT', 'session expired');
      if (s.status !== 'ISSUED') throw err(409, 'STATE_CONFLICT', 'session already completed');
      validatePayload(b.event, b.payload);
      if (b.event === 'experience.completed' && now() - s.startedAt < manifest.min_duration_seconds * 1000)
        throw err(422, 'VALIDATION_ERROR', 'completed too fast');
      const e = await pushEvent({ session_id: b.session_id, learner: s.learner, event: b.event, payload: b.payload || {}, assurance: 'E0' });
      if (b.event === 'experience.completed') { s.status = 'COMPLETED'; await store.set(`sess:${b.session_id}`, S(s), H4); }
      return ok({ ok: true, seq: e.seq });
    }
    if (m === 'GET' && p === '/api/experiences/events') {
      const since = Number(query.get('since_seq') || 0);
      const all = (await store.lrange('ev:list', 0, -1)).map(J);
      return ok({ events: all.filter(e => e.seq > since) });
    }

    // --- Quizzes (E1) ---
    if (m === 'GET' && p === '/api/la01/quiz') return ok(publicQuiz(quizOf(query.get('part')), query.get('lang')));
    if (m === 'POST' && p === '/api/la01/quiz/grade') {
      const part = b.part || 'final';
      const QUIZ = quizOf(part);
      const s = b.session_id ? J(await store.get(`sess:${b.session_id}`)) : null;
      const who = s?.learner || String(b.learner || 'anonymous').slice(0, 40);
      const n = await store.incr(`att:${who}:${part}`, D30);
      if (n > QUIZ.passRule.maxAttempts) throw err(409, 'STATE_CONFLICT', normLang(b.lang) === 'en' ? 'No attempts left' : 'Đã hết lượt làm bài');
      const r = gradeQuiz(QUIZ, b.answers || {}, b.lang);
      await pushEvent({ session_id: b.session_id || null, learner: who, event: 'quiz.graded',
        payload: { part, code: QUIZ.code, correct: r.correct, total: r.total, passed: r.passed, attempt: n }, assurance: 'E1' });
      return ok({ ...r, part, attempt: n, maxAttempts: QUIZ.passRule.maxAttempts, assurance: 'E1' });
    }

    // --- Classroom rooms ---
    if (p.startsWith('/api/la01/rooms') && !classroom) throw err(503, 'CLASSROOM_OFF', 'classroom needs shared storage');
    if (m === 'POST' && p === '/api/la01/rooms') {
      const code = await newRoomCode();
      const room = { code, captain: String(b.captainName || 'Captain').slice(0, 40), captainToken: token(), step: steps[0] || 'intro', simCmd: null, createdAt: now(), updatedAt: now() };
      await saveRoom(room);
      return ok({ code, captainToken: room.captainToken });
    }
    const rm = p.match(/^\/api\/la01\/rooms\/([A-Z0-9-]+)(\/(join|step|progress))?$/);
    if (rm) {
      const room = await loadRoom(rm[1]);
      const LK = `roomL:${room.code}`, MK = `roomM:${room.code}`, SK = `roomS:${room.code}`;  // learners, member→token, last seen
      const action = rm[3];
      if (m === 'POST' && action === 'join') {
        const memberId = String(b.memberId || '').trim().toUpperCase().slice(0, 16);
        if (!/^[A-Z0-9_-]{2,16}$/.test(memberId)) throw err(422, 'VALIDATION_ERROR', 'member ID: 2–16 letters or digits');
        let t = await store.hget(MK, memberId);
        let L = t ? J(await store.hget(LK, t)) : null;
        if (!L) { t = token(); L = { memberId, name: String(b.name || '').slice(0, 40), step: room.step, answers: {} }; await store.hset(MK, memberId, t, H12); }
        await store.hset(LK, t, S(L), H12);
        await store.hset(SK, t, now(), H12);
        return ok({ learnerToken: t, step: room.step, captain: room.captain });
      }
      if (m === 'POST' && action === 'step') {
        if (b.captainToken !== room.captainToken) throw err(403, 'FORBIDDEN', 'captain only');
        if (b.step && !steps.includes(b.step)) throw err(422, 'VALIDATION_ERROR', 'unknown step');
        if (b.step) room.step = b.step;
        if (b.simCmd !== undefined) room.simCmd = b.simCmd ? { ...b.simCmd, at: now() } : null;
        room.updatedAt = now();
        await saveRoom(room);
        return ok({ ok: true, step: room.step });
      }
      if (m === 'POST' && action === 'progress') {
        const L = J(await store.hget(LK, String(b.learnerToken || '')));
        if (!L) throw err(403, 'FORBIDDEN', 'not in room');
        if (b.step && steps.includes(b.step)) L.step = b.step;
        if (b.answer && typeof b.answer.id === 'string') L.answers[b.answer.id.slice(0, 40)] = { choice: String(b.answer.choice).slice(0, 20), ok: !!b.answer.ok };
        await store.hset(LK, b.learnerToken, S(L));
        await store.hset(SK, b.learnerToken, now());
        return ok({ ok: true });
      }
      if (m === 'GET' && !action) {
        const t = query.get('token') || '';
        const base = { code: room.code, captain: room.captain, step: room.step, simCmd: room.simCmd, updatedAt: room.updatedAt };
        if (t === room.captainToken) {
          const [all, seen] = await Promise.all([store.hgetall(LK), store.hgetall(SK)]);
          const learners = Object.entries(all).map(([tk, v]) => { const l = J(v); return { memberId: l.memberId, name: l.name, step: l.step,
            online: now() - Number(seen[tk] || 0) < 15000, answers: l.answers }; });
          const stats = {};
          for (const l of learners) for (const [id, a] of Object.entries(l.answers)) {
            stats[id] ??= { ok: 0, wrong: 0, choices: {} };
            stats[id][a.ok ? 'ok' : 'wrong']++; stats[id].choices[a.choice] = (stats[id].choices[a.choice] || 0) + 1;
          }
          return ok({ ...base, learners, stats });
        }
        // learners poll every 2 s: keep this to 2 store commands (read room + mark seen)
        if (/^[\w-]{16}$/.test(t)) await store.hset(SK, t, now());
        return ok(base);
      }
    }
    throw err(404, 'NOT_FOUND', 'no route');
  };
}

/** Same payload shape for both hosts: { error, message }. */
export function errorBody(e) {
  return { status: e.status || 500, body: { error: e.code || (e.status ? 'ERROR' : 'INTERNAL'), message: e.status ? e.message : 'internal error' } };
}
