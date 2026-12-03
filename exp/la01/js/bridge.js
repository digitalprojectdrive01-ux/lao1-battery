// progress-bridge (same contract as the ESP32 Labs fork):
// - always keeps local progress in localStorage (resume where you left off)
// - when running inside the Lean Academy shell (iframe + session_id), posts
//   { type: "pa.event", session_id, event, payload } to the parent window.
// Events from here are E0 (self-reported). The shell validates origin and forwards.

const KEY = 'la01-battery:v1:';

function safeGet(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } }
function safeSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } }

export function createBridge(params) {
  const sessionId = params.get('session_id') || null;
  const inFrame = window.parent && window.parent !== window;
  let parentOrigin = params.get('parent_origin') || null;
  if (!parentOrigin && document.referrer) { try { parentOrigin = new URL(document.referrer).origin; } catch { /* ignore */ } }
  if (!parentOrigin) parentOrigin = location.origin;
  const started = Date.now();
  const log = [];

  return {
    sessionId,
    embedded: !!(inFrame && sessionId),
    emit(event, payload = {}) {
      const e = { event, payload, at: new Date().toISOString() };
      log.push(e);
      if (inFrame && sessionId) {
        try { window.parent.postMessage({ type: 'pa.event', session_id: sessionId, event, payload }, parentOrigin); } catch { /* ignore */ }
      }
      return e;
    },
    minutes() { return Math.round((Date.now() - started) / 60000); },
    load(learner) { return safeGet(KEY + (learner || 'anon')); },
    save(learner, data) { safeSet(KEY + (learner || 'anon'), { ...data, savedAt: Date.now() }); },
    clear(learner) { try { localStorage.removeItem(KEY + (learner || 'anon')); } catch { /* ignore */ } },
    get log() { return log.slice(); },
  };
}
