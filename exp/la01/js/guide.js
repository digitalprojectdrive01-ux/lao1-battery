// Captain Volty as an on-screen guide.
// - tour(waypoints): walks to each point in order with a speech bubble (first visit of a step)
// - idle hint: if the learner does nothing for a while, Volty walks to the next thing to click and points at it
// - react(kind): short pose + line after an answer (ok / worried / cheer / think / salute)
// Poses are the 8 sticker images in assets/volty/.

import { L, onLangChange } from './i18n.js';

export const POSES = ['wave', 'wink', 'ok', 'cheer', 'fire', 'think', 'surprised', 'worried', 'tired', 'sleep', 'inspect', 'read', 'laptop', 'checklist',
  'megaphone', 'present', 'idea', 'settings', 'target', 'stop', 'point', 'salute', 'safety', 'fives', 'graduate', 'maint', 'captain'];
const PRELOAD = ['wave', 'point', 'ok', 'wink', 'think', 'worried', 'read', 'target', 'present', 'stop', 'cheer', 'tired', 'sleep'];
const IDLE_TIRED_MS = 40000;
const IDLE_HINT_MS = 15000;
const IDLE_SLEEP_MS = 60000;

export function createGuide({ getTarget, isReduced = () => false, isBlocked = () => false } = {}) {
  const root = document.createElement('div');
  root.className = 'guide home';
  root.innerHTML = `
    <div class="guide-bubble" role="status" aria-live="polite">
      <p class="g-text"></p>
      <div class="g-actions"><button type="button" class="g-next"></button><button type="button" class="g-skip"></button></div>
    </div>
    <img class="guide-img" alt="Captain Volty" draggable="false">`;
  document.body.append(root);
  const img = root.querySelector('.guide-img');
  const bubble = root.querySelector('.guide-bubble');
  const text = root.querySelector('.g-text');
  const btnNext = root.querySelector('.g-next');
  const btnSkip = root.querySelector('.g-skip');
  PRELOAD.forEach(p => { const i = new Image(); i.src = `./assets/volty/${p}.webp`; }); // preload the common poses

  const ask = document.createElement('button');
  ask.type = 'button'; ask.className = 'ask-volty';
  ask.innerHTML = `<img src="./assets/volty/think.webp" alt=""><span></span>`;
  document.body.append(ask);
  const label = () => {
    btnNext.textContent = L('Tiếp ›', 'Next ›');
    btnSkip.textContent = L('Bỏ qua', 'Skip');
    ask.title = L('Không biết bấm gì tiếp? Hỏi Volty (phím H)', 'Not sure what to click next? Ask Volty (H key)');
    ask.querySelector('span').textContent = L('Hỏi Volty', 'Ask Volty');
  };
  label();
  onLangChange(label);

  let target = null, tourQ = null, tourTimer = 0, idleTimer = 0, sleepTimer = 0, tiredTimer = 0, hideTimer = 0, asleep = false, enabled = true, okFlip = false;
  const mobile = () => matchMedia('(max-width: 900px)').matches;

  function pose(p) { img.src = `./assets/volty/${POSES.includes(p) ? p : 'wave'}.webp`; root.dataset.pose = p; }
  function say(msg, { buttons = false } = {}) {
    text.textContent = msg || '';
    bubble.hidden = !msg;
    root.querySelector('.g-actions').hidden = !buttons;
  }
  function clearTarget() { target?.classList.remove('guide-target'); target = null; }
  function goHome() {
    clearTarget();
    root.classList.add('home'); root.classList.remove('flip', 'bub-left');
    root.style.left = ''; root.style.top = '';
  }
  function placeNear(el) {
    clearTarget();
    target = el; el.classList.add('guide-target');
    if (mobile()) { goHome(); target = el; el.classList.add('guide-target'); return; } // docked on phones; the target pulses
    const r = el.getBoundingClientRect();
    const W = root.offsetWidth || 110, H = root.offsetHeight || 140;
    let left, flip = false;
    if (r.left > W + 24) left = r.left - W - 8;                   // stand on the left, point right
    else { left = Math.min(innerWidth - W - 8, r.right + 8); flip = true; } // stand on the right, point left
    let top = r.top + r.height / 2 - H * 0.55;
    top = Math.max(60, Math.min(innerHeight - H - 8, top));
    root.classList.remove('home');
    root.classList.toggle('flip', flip);
    root.classList.toggle('walking', !isReduced());
    root.style.left = left + 'px'; root.style.top = top + 'px';
    root.classList.toggle('bub-left', left + 280 > innerWidth);
    setTimeout(() => root.classList.remove('walking'), 900);
  }
  function scrollIntoViewIfNeeded(el) {
    const r = el.getBoundingClientRect();
    if (r.top < 60 || r.bottom > innerHeight - 20) el.scrollIntoView({ block: 'center', behavior: isReduced() ? 'auto' : 'smooth' });
  }
  function pointAt(el, msg, p = 'point') {
    if (!el || !el.isConnected) { goHome(); pose(p === 'point' ? 'think' : p); say(msg); return; }
    scrollIntoViewIfNeeded(el);
    setTimeout(() => { pose(p); placeNear(el); say(msg); }, isReduced() ? 0 : 350);
  }

  // ---- tour ------------------------------------------------------------------
  function stopTour() { clearTimeout(tourTimer); tourQ = null; root.classList.remove('touring'); }
  function nextWaypoint() {
    clearTimeout(tourTimer);
    if (!tourQ || !tourQ.length) { stopTour(); goHome(); say(''); pose('ok'); armIdle(); return; }
    const w = tourQ.shift();
    root.classList.add('touring');
    pointAt(w.el, w.text, w.pose || 'point');
    setTimeout(() => say(w.text, { buttons: true }), isReduced() ? 0 : 360);
    tourTimer = setTimeout(nextWaypoint, w.ms || 4200);
  }
  btnNext.addEventListener('click', (e) => { e.stopPropagation(); nextWaypoint(); });
  btnSkip.addEventListener('click', (e) => { e.stopPropagation(); stopTour(); goHome(); say(''); pose('ok'); armIdle(); });

  // ---- idle hint & sleep -----------------------------------------------------
  function hint() {
    if (!enabled) return;
    if (isBlocked()) { goHome(); pose('salute'); say(L('Bạn đã xong bài này. Chờ Captain mở bài tiếp theo nhé!', 'You have finished this lesson. Wait for the Captain to open the next one!')); return; }
    const t = getTarget?.();
    if (!t) return;
    pointAt(t.el, t.text, t.pose || 'point');
  }
  function armIdle() {
    clearTimeout(idleTimer); clearTimeout(sleepTimer); clearTimeout(tiredTimer);
    if (!enabled) return;
    idleTimer = setTimeout(() => { if (!tourQ) hint(); }, IDLE_HINT_MS);
    tiredTimer = setTimeout(() => { if (!tourQ) { goHome(); pose('tired'); say(L('Hơi mệt à? Bấm "Hỏi Volty" nếu chưa biết làm gì tiếp nhé.', 'A bit tired? Click "Ask Volty" if you are not sure what to do next.')); } }, IDLE_TIRED_MS);
    sleepTimer = setTimeout(() => {
      if (tourQ) return;
      asleep = true; goHome(); pose('sleep'); say(L('Zzz… Bạn còn đó không? Chạm vào bất kỳ đâu để học tiếp.', 'Zzz… Are you still there? Tap anywhere to continue.'));
    }, IDLE_SLEEP_MS);
  }
  function onActivity(e) {
    if (root.contains(e.target) || ask.contains(e.target)) return;
    if (tourQ && e.type === 'pointerdown') { stopTour(); goHome(); say(''); pose('ok'); }
    if (asleep) { asleep = false; pose('wave'); say(L('Chào mừng trở lại! Mình tiếp tục nhé.', 'Welcome back! Let\'s carry on.')); clearTimeout(hideTimer); hideTimer = setTimeout(() => say(''), 2500); }
    else if (target && e.type === 'pointerdown') { clearTarget(); goHome(); say(''); pose('ok'); }
    armIdle();
  }
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(ev => addEventListener(ev, onActivity, { passive: true, capture: true }));
  ask.addEventListener('click', () => { stopTour(); hint(); armIdle(); });
  addEventListener('keydown', (e) => { if ((e.key === 'h' || e.key === 'H') && !e.target.matches('input, textarea')) { stopTour(); hint(); } });
  addEventListener('resize', () => { if (target && !mobile()) placeNear(target); });

  goHome(); pose('wave'); say('');

  return {
    tour(waypoints, { intro } = {}) {
      stopTour(); clearTimeout(hideTimer);
      tourQ = waypoints.filter(w => w && (w.el || w.text));
      if (intro) { goHome(); pose(intro.pose || 'wave'); say(intro.text, { buttons: true }); tourTimer = setTimeout(nextWaypoint, intro.ms || 3200); root.classList.add('touring'); }
      else nextWaypoint();
    },
    react(kind, msg) {
      if (tourQ) stopTour();
      clearTimeout(hideTimer);
      if (kind === 'ok') { okFlip = !okFlip; kind = okFlip ? 'ok' : 'wink'; }
      goHome(); pose(kind); say(msg || '');
      hideTimer = setTimeout(() => { say(''); if (root.dataset.pose !== 'sleep') pose('wave'); }, 3200);
      armIdle();
    },
    hint, home() { stopTour(); goHome(); say(''); },
    setEnabled(v) { enabled = v; root.hidden = !v; ask.hidden = !v; if (!v) { stopTour(); clearTarget(); } else armIdle(); },
    armIdle,
  };
}
