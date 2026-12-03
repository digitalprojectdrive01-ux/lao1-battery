// Classroom sync (TIMWOOD Fly pattern): the captain sets the step, learners poll
// and follow. Polling (not SSE) so it works behind proxies and on serverless hosts.

async function j(method, url, body) {
  const r = await fetch(url, { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(data.message || r.statusText), { status: r.status, code: data.error });
  return data;
}

export function createApi(base = '') {
  const u = (p) => base.replace(/\/$/, '') + p;
  return {
    /** { ok, classroom } — classroom is false on hosts without shared storage (e.g. Vercel without Redis). */
    async health() { try { const h = await j('GET', u('/api/la01/health')); return { ok: !!h.ok, classroom: h.classroom !== false }; } catch { return { ok: false, classroom: false }; } },
    quiz: (part = 'final', lang = 'vi') => j('GET', u(`/api/la01/quiz?part=${encodeURIComponent(part)}&lang=${encodeURIComponent(lang)}`)),
    grade: (part, answers, session_id, learner, lang = 'vi') => j('POST', u('/api/la01/quiz/grade'), { part, answers, session_id, learner, lang }),
    createRoom: (captainName) => j('POST', u('/api/la01/rooms'), { captainName }),
    join: (code, memberId, name) => j('POST', u(`/api/la01/rooms/${encodeURIComponent(code)}/join`), { memberId, name }),
    room: (code, token) => j('GET', u(`/api/la01/rooms/${encodeURIComponent(code)}?token=${encodeURIComponent(token)}`)),
    setStep: (code, captainToken, step, simCmd) => j('POST', u(`/api/la01/rooms/${encodeURIComponent(code)}/step`), { captainToken, step, simCmd }),
    progress: (code, learnerToken, step, answer) => j('POST', u(`/api/la01/rooms/${encodeURIComponent(code)}/progress`), { learnerToken, step, answer }),
  };
}

/** Poll a room every `ms`. Calls onUpdate(room) when anything changes. Returns stop(). */
export function pollRoom(api, code, token, onUpdate, onError, ms = 2000) {
  let stopped = false, last = '';
  async function tick() {
    if (stopped) return;
    try {
      const room = await api.room(code, token);
      const sig = JSON.stringify(room);
      if (sig !== last) { last = sig; onUpdate(room); }
    } catch (e) { onError?.(e); }
    if (!stopped) setTimeout(tick, document.hidden ? ms * 3 : ms);
  }
  tick();
  return () => { stopped = true; };
}
