// LA-01 battery edition — Lean Academy experience: UI flow, classroom sync, bridge.
import { simulate, SCENARIOS, createPullGame, pullDecide, pullView, pullMetrics } from './sim.js';
import { gradeQuiz, localizeQuiz } from './grade.js';
import { initLang, lang, L, num, locale, onLangChange, wireSwitches } from './i18n.js';
import { createBridge } from './bridge.js';
import { createApi, pollRoom } from './sync.js';
import { mountVisual } from './visuals.js';
import { createGuide } from './guide.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
initLang(params);
const bridge = createBridge(params);
const api = createApi(params.get('api') || '');

// ---------------------------------------------------------------- DOM helper
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c !== null && c !== undefined && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c)));
  return el;
}
const voltyAvatar = (cls = '', pose = 'wave') => h('img', { class: 'volty-img ' + cls, src: `./assets/volty/${pose}.webp`, alt: '', 'aria-hidden': 'true' });
// Which Volty outfit/pose fits each step
const STEP_POSE = { 't-intro': 'wave', 't-value': 'inspect', 't-principles': 'idea', 't-stream': 'laptop', 't-flowpull': 'present', 't-jidoka': 'stop', 't-recap': 'checklist', 't-quiz': 'think',
  intro: 'megaphone', value: 'inspect', stream: 'point', flow: 'present', pull: 'safety', perfection: 'settings', quiz: 'think', done: 'graduate' };

// ---------------------------------------------------------------- state
const S = {
  content: null, steps: [], idx: 0, furthest: 0,
  mode: 'self', learner: { memberId: '', name: '' },
  done: {}, attempts: {}, mistakes: 0,
  v1: { rows: [], k: 0, playing: false, played: false, timer: 0 },
  pull: null, pullDone: false, pullMetrics: null,
  quizzes: { theory: { data: null, answers: {}, result: null, practice: false, attempts: 0 }, final: { data: null, answers: {}, result: null, practice: false, attempts: 0 } },
  room: null, // { code, token, captainStepIdx, lastSimAt, stop }
  view3d: true, reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
  apiOk: false, scene: null, completedSent: false, valueSeen: new Set(), streamParts: {},
};
const V1 = simulate(SCENARIOS.V1);
const V2 = simulate(SCENARIOS.V2);
const EV = simulate(SCENARIOS.EVAL);
const step = () => S.steps[S.idx];
if (params.has('debug')) window.__LA01 = S;
const isCaptain = () => S.mode === 'captain';
const isClass = () => S.mode === 'class';

// ---------------------------------------------------------------- boot
async function boot() {
  await loadContent(lang());
  wireSwitches();
  onLangChange(switchLang);
  if (S.reduced) document.body.classList.add('reduce-motion');
  { const hh = await api.health(); S.apiOk = hh.ok; S.classOk = hh.ok && hh.classroom; }
  setupGate();
  // Launched by the Lean Academy shell: skip the gate.
  if (bridge.sessionId) {
    S.learner = { memberId: (params.get('learner') || 'LEARNER').toUpperCase(), name: params.get('name') || '' };
    return start('self');
  }
}

// ---------------------------------------------------------------- language
const CONTENT_CACHE = {};
async function loadContent(l) {
  if (!CONTENT_CACHE[l]) {
    const get = (f) => fetch(`./content/${f}.${l}.json`, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(f + '.' + l); return r.json(); });
    const [content, theory] = await Promise.all([get('la01'), get('la01.theory')]);
    CONTENT_CACHE[l] = { content, theory };
  }
  const { content, theory } = CONTENT_CACHE[l];
  S.content = content; S.theory = theory;
  // one progress key for both languages: switching language never loses progress
  S.contentVersion = `${content.meta.contentVersion}+${theory.meta.contentVersion}`;
  S.steps = [...theory.steps.map(x => ({ ...x, part: 1 })), ...content.steps.map(x => ({ ...x, part: 2 }))];
}
async function switchLang(l) {
  const id = S.steps[S.idx]?.id;
  try { await loadContent(l); } catch (e) { console.error(e); return; }
  S.idx = Math.max(0, S.steps.findIndex(s => s.id === id));
  for (const part of ['theory', 'final']) {
    const Q = S.quizzes[part];
    if (Q.raw) Q.data = localizeQuiz(Q.raw, l);   // practice: re-localize the local copy
    else Q.data = null;                           // server: fetch again in the new language (answers stay)
  }
  if (!S.mode || $('app').hidden) return;          // still on the gate: setupGate re-labels itself
  stopV1(); stopDemo();
  S.guide?.home();
  S.scene?.setLang?.(l);
  renderModeBadge(); render();
}

function setupGate() {
  let mode = params.get('room') ? 'join' : 'self';
  const tabs = [...document.querySelectorAll('.mode-tab')];
  const go = $('gateGo');
  const apply = () => {
    tabs.forEach(t => t.setAttribute('aria-selected', String(t.dataset.mode === mode)));
    document.querySelectorAll('.gate-form .field').forEach(f => { f.hidden = !f.dataset.for.split(' ').includes(mode); });
    go.textContent = { self: L('Bắt đầu tự học', 'Start self-study'), join: L('Vào lớp', 'Join class'), captain: L('Tạo lớp học', 'Create a class') }[mode];
    $('gateError').textContent = '';
    if ((mode !== 'self') && !S.classOk) $('gateError').textContent = L('Chế độ lớp học chưa được bật trên server này. Hiện chỉ dùng được Tự học.', 'Class mode is not enabled on this server. Only self-study is available right now.');
  };
  tabs.forEach(t => t.addEventListener('click', () => { mode = t.dataset.mode; apply(); }));
  if (params.get('room')) $('fRoom').value = params.get('room').toUpperCase();
  apply();
  onLangChange(() => { if (!$('gate').hidden) apply(); });
  $('gateForm').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const member = $('fMember').value.trim().toUpperCase();
    const name = $('fName').value.trim();
    const room = $('fRoom').value.trim().toUpperCase();
    const err = (m) => { $('gateError').textContent = m; };
    try {
      if (mode === 'captain') {
        if (!S.classOk) return err(L('Chế độ lớp học chưa được bật trên server này.', 'Class mode is not enabled on this server.'));
        const r = await api.createRoom(name || 'Captain');
        S.room = { code: r.code, token: r.captainToken, lastSimAt: 0 };
        S.learner = { memberId: 'CAPTAIN', name: name || 'Captain' };
        return start('captain');
      }
      if (!/^[A-Z0-9_-]{2,16}$/.test(member)) return err(L('Member ID cần 2–16 ký tự chữ hoặc số.', 'Member ID needs 2–16 letters or digits.'));
      S.learner = { memberId: member, name };
      if (mode === 'join') {
        if (!room) return err(L('Nhập mã lớp do Captain cung cấp.', 'Enter the class code from your Captain.'));
        const r = await api.join(room, member, name);
        S.room = { code: room, token: r.learnerToken, captainStepIdx: stepIndex(r.step), lastSimAt: Date.now() };
        return start('class');
      }
      return start('self');
    } catch (e) { err(apiError(e)); }
  });
}

function apiError(e) {
  if (e.status === 404) return L('Không tìm thấy mã lớp. Kiểm tra lại với Captain.', 'Class code not found. Check it with your Captain.');
  if (e.status === 422) return L('Member ID cần 2–16 ký tự chữ hoặc số.', 'Member ID needs 2–16 letters or digits.');
  if (e.status === 409) return L('Đã hết lượt làm bài.', 'No attempts left.');
  if (e.code === 'CLASSROOM_OFF') return L('Chế độ lớp học chưa được bật trên server này.', 'Class mode is not enabled on this server.');
  return L('Không kết nối được server. Thử lại sau.', 'Cannot reach the server. Please try again.');
}

const stepIndex = (id) => Math.max(0, S.steps.findIndex(s => s.id === id));

async function start(mode) {
  S.mode = mode;
  $('gate').hidden = true; $('app').hidden = false;
  // resume (self mode only; simulations always restart from the initial state)
  const saved = mode === 'self' ? bridge.load(S.learner.memberId) : null;
  if (saved && saved.contentVersion === S.contentVersion) {
    S.done = saved.done || {}; S.furthest = saved.furthest || 0; S.idx = Math.min(saved.idx || 0, S.steps.length - 1);
    S.attempts = saved.attempts || {}; S.mistakes = saved.mistakes || 0; S.v1.played = !!S.done.flowSim;
    S.pullDone = !!S.done.pull; S.pullMetrics = saved.pullMetrics || null;
  }
  if (mode === 'class') S.idx = S.room.captainStepIdx;
  renderModeBadge();
  await initScene();
  wireChrome();
  if (mode === 'captain') openCaptain();
  if (mode === 'class') followCaptain();
  if (mode !== 'captain') {
    S.guide = createGuide({ getTarget: nextTarget, isReduced: () => S.reduced,
      isBlocked: () => isClass() && canLeave(step().id) && S.idx + 1 > S.room.captainStepIdx });
  }
  bridge.emit('experience.started', { mode });
  render();
}

function renderModeBadge() {
  const m = S.mode;
  $('modeBadge').textContent = m === 'self' ? `${S.learner.memberId} · ${L('Tự học', 'Self-study')}` : m === 'class' ? `${S.learner.memberId} · ${L('Lớp', 'Class')} ${S.room.code}` : `Captain · ${S.room.code}`;
}

async function initScene() {
  const host = $('canvasHost');
  let ok = false;
  try {
    const mod = await import('./scene3d.js');
    if (mod.webglAvailable()) { S.scene = mod.createScene(host, { reducedMotion: S.reduced }); ok = !!S.scene; }
    if (S.scene) S.scene.onPick((i) => markCondition(i));
  } catch (e) { console.warn('3D unavailable', e); }
  if (!ok) { S.view3d = false; $('btnView').disabled = true; $('btnView').title = L('Thiết bị không hỗ trợ 3D', 'This device does not support 3D'); }
  if (matchMedia('(max-width: 600px)').matches && navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) {
    // low-end phones: keep 3D but let the learner switch; the 2D strip is always visible on phones.
  }
  applyView();
}

function applyView() {
  document.querySelector('.stage').classList.toggle('flat-only', !S.view3d);
  $('btnView').textContent = S.view3d ? '2D' : '3D';
  $('btnView').setAttribute('aria-pressed', String(!S.view3d));
}

function wireChrome() {
  $('btnPrev').addEventListener('click', () => go(S.idx - 1));
  $('btnNext').addEventListener('click', () => go(S.idx + 1));
  $('btnView').addEventListener('click', () => { S.view3d = !S.view3d; applyView(); });
  $('btnMotion').addEventListener('click', () => {
    S.reduced = !S.reduced; document.body.classList.toggle('reduce-motion', S.reduced);
    $('btnMotion').setAttribute('aria-pressed', String(S.reduced)); S.scene?.setReducedMotion(S.reduced);
    if (step().part === 1) render();
  });
  $('btnResetView').addEventListener('click', () => S.scene?.resetView());
  document.addEventListener('keydown', onKey);
}

function onKey(e) {
  if (e.target.matches('input, textarea')) return;
  if (e.key === 'v' || e.key === 'V') { if (!$('btnView').disabled) $('btnView').click(); return; }
  if ((e.key === 'c' || e.key === 'C') && isCaptain()) { toggleCaptain(); return; }
  const n = Number(e.key);
  if (!n) return;
  const btns = [...$('interaction').querySelectorAll('[data-key]')].filter(b => !b.disabled);
  const b = btns.find(x => x.dataset.key === String(n));
  if (b) { e.preventDefault(); b.click(); }
}

// ---------------------------------------------------------------- navigation
function canLeave(id) {
  if (isCaptain()) return true;
  return !!S.done[id];
}
function maxAllowed() {
  if (isCaptain()) return S.steps.length - 1;
  if (isClass()) return S.room.captainStepIdx;
  return S.furthest;
}
function go(i, { fromCaptain = false } = {}) {
  if (i < 0 || i >= S.steps.length) return;
  if (!fromCaptain && i > S.idx && !canLeave(step().id)) return;
  if (!fromCaptain && i > maxAllowed() && !(i === S.idx + 1 && canLeave(step().id) && !isClass())) return;
  stopV1(); stopDemo();
  S.idx = i; S.furthest = Math.max(S.furthest, i);
  if (isCaptain()) api.setStep(S.room.code, S.room.token, step().id).catch(() => {});
  if (isClass()) api.progress(S.room.code, S.room.token, step().id).catch(() => {});
  persist();
  render();
  $('panel').scrollTop = 0;
  $('panel').focus({ preventScroll: true });
}
function complete(id) {
  if (!S.done[id]) {
    S.done[id] = true;
    if (['intro', 'value', 'stream', 'flow', 'pull', 'perfection', 't-intro', 't-value', 't-principles', 't-stream', 't-flowpull', 't-jidoka', 't-recap'].includes(id)) bridge.emit('lesson.completed', { lesson: id, attempts: S.attempts[id] || 1 });
  }
  if (!isClass()) S.furthest = Math.max(S.furthest, Math.min(S.idx + 1, S.steps.length - 1));
  persist(); renderNav(); renderStepper();
}
function persist() {
  if (S.mode !== 'self') return;
  bridge.save(S.learner.memberId, { contentVersion: S.contentVersion, lang: lang(), idx: S.idx, furthest: S.furthest, done: S.done,
    attempts: S.attempts, mistakes: S.mistakes, pullMetrics: S.pullMetrics });
}
function recordAnswer(id, choice, ok) {
  S.attempts[step().id] = (S.attempts[step().id] || 0) + 1;
  if (!ok) S.mistakes++;
  if (isClass()) api.progress(S.room.code, S.room.token, step().id, { id, choice, ok }).catch(() => {});
}

// ---------------------------------------------------------------- render
function render() {
  const s = step();
  renderStepper();
  const partLabel = s.part === 1 ? L('Phần 1 · Lý thuyết', 'Part 1 · Theory') : L('Phần 2 · Mô phỏng', 'Part 2 · Simulation');
  $('lessonChip').textContent = [partLabel, s.phase, s.chip, s.minutes ? num(s.minutes) + ' ' + L('phút', 'min') : ''].filter(Boolean).join(' · ');
  // Vietnamese shows the English Lean term next to it; English shows the term alone
  $('lessonTitle').replaceChildren(...(lang() === 'en' ? [s.principle.en] : [s.principle.vi + ' — ', h('span', { lang: 'en', text: s.principle.en })]));
  $('lessonMeta').textContent = s.part === 1 ? S.theory.meta.model : S.content.meta.order;
  $('volty').replaceChildren(...s.volty.map((t) => h('div', { class: 'say' }, voltyAvatar('', STEP_POSE[s.id] || 'wave'), h('p', { class: 'bubble', text: t }))));
  $('feedback').replaceChildren();
  renderCallout(s.callout);
  S.scene?.resetEvent?.();
  S.scene?.setMode(s.scene);
  S.scene?.showFlows({ product: true, info: false });
  S.scene?.highlight(null);
  S.scene?.setTags?.(s.tags || null);
  const theoryMode = s.part === 1;
  document.querySelector('.stage').classList.toggle('theory', theoryMode);
  S.scene?.setActive?.(!theoryMode);
  if (theoryMode && s.kind === 'quiz') showIllustration('recap-tiles', L('Ôn lại 5 điều trước khi làm bài', 'Review 5 things before the test'), '');
  const r = s.kind === 'theory' ? renderTheory : (s.kind === 'quiz' ? renderQuiz
    : { intro: renderIntro, value: renderValue, stream: renderStream, flow: renderFlow, pull: renderPull, perfection: renderPerfection, done: renderDone }[s.id]);
  $('interaction').replaceChildren();
  r(s);
  renderNav();
  scheduleTour(s);
}

function renderStepper() {
  const nav = $('stepper');
  const cur = step().part;
  const pill = (part, label) => {
    const ids = S.steps.filter(x => x.part === part);
    const done = ids.filter(x => S.done[x.id]).length;
    const first = S.steps.findIndex(x => x.part === part);
    const b = h('button', { class: 'part-pill' + (cur === part ? ' on' : ''), type: 'button', onclick: () => go(first) }, label, h('span', { class: 'cnt', text: `${done}/${ids.length}` }));
    b.disabled = first > maxAllowed() && cur !== part;
    return b;
  };
  const chips = S.steps.map((s, i) => [s, i]).filter(([s]) => s.part === cur).map(([s, i]) => {
    const b = h('button', { class: 'step-chip' + (S.done[s.id] ? ' done' : ''), type: 'button', 'aria-current': i === S.idx ? 'step' : null,
      title: lang() === 'en' ? `${s.chip} · ${s.principle.en}` : `${s.chip} · ${s.principle.vi} (${s.principle.en})`, onclick: () => go(i) }, h('span', { class: 'dot' }), s.chip);
    b.disabled = i > maxAllowed() && i !== S.idx;
    return b;
  });
  nav.replaceChildren(pill(1, L('Phần 1 · Lý thuyết', 'Part 1 · Theory')), pill(2, L('Phần 2 · Mô phỏng', 'Part 2 · Simulation')), h('span', { class: 'sep', 'aria-hidden': 'true' }), ...chips);
  nav.querySelector('[aria-current=step]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

function renderNav() {
  const s = step();
  $('btnPrev').disabled = S.idx === 0;
  const last = S.idx === S.steps.length - 1;
  $('btnNext').hidden = last;
  const blockedByCaptain = isClass() && S.idx + 1 > S.room.captainStepIdx;
  $('btnNext').disabled = !canLeave(s.id) || blockedByCaptain;
  $('followNote').hidden = !(isClass() && blockedByCaptain && canLeave(s.id));
  $('followNote').textContent = L('Chờ Captain mở bài tiếp theo', 'Waiting for the Captain to open the next lesson');
}

function renderCallout(c) {
  const el = $('callout');
  if (!c) { el.hidden = true; return; }
  el.hidden = false; el.open = false;
  el.replaceChildren(
    h('summary', { text: L('Thực tế ngành pin', 'Battery industry facts') }),
    h('p', { text: c.text }),
    h('p', { class: 'src' }, L('Nguồn: ', 'Source: '), h('a', { href: c.url, target: '_blank', rel: 'noopener', text: c.source }), ` · ${L('Mức tin cậy', 'Reliability')}: ${c.trust}`));
}

function fb(kind, title, text) {
  if (S.guide && kind !== 'info') S.guide.react(kind === 'ok' ? (fb.cheer ? 'cheer' : 'ok') : (fb.stop ? 'stop' : 'worried'),
    kind === 'ok' ? (title || L('Đúng rồi!', 'Correct!')) : (title || L('Chưa đúng, thử lại nhé!', 'Not quite, try again!')));
  fb.cheer = fb.stop = false;
  const el = h('div', { class: 'fb ' + kind }, title ? h('strong', { text: title }) : null, text);
  $('feedback').replaceChildren(el);
  requestAnimationFrame(() => el.scrollIntoView({ block: 'center', behavior: S.reduced ? 'auto' : 'smooth' }));
}

function setKpis(list) {
  $('kpis').replaceChildren(...list.map(k => h('div', { class: 'kpi ' + (k.cls || '') }, h('b', { text: k.v }), h('span', { text: k.l }))));
}

/** One place that updates both the 3D scene and the text/2D view. */
function showLine({ upstream = 0, wip = 0, done = 0, demand = 50, clock = '09:00', signal, starved = null, highlight = null, info = null }) {
  S.scene?.setState({ upstream, wip, done, demand, clockLabel: clock, signal });
  const st = S.content.meta.stations;
  const q = {
    cell: { t: L('Khay cell cùng bin', 'Same-bin cell trays'), cls: '' },
    assy: { t: upstream ? L(`Chờ bàn giao: ${upstream} pack`, `Awaiting hand-off: ${upstream} packs`) : L('Không có hàng chờ bàn giao', 'Nothing awaiting hand-off'), cls: upstream ? 'warn' : 'ok' },
    eol: { t: L('Đạt EOL trước khi bàn giao', 'Pass EOL before hand-off'), cls: '' },
    pack: { t: L(`Chờ đóng gói: ${wip} · Sẵn sàng giao: ${done}/${demand}`, `Waiting for packing: ${wip} · Ready to ship: ${done}/${demand}`), cls: done >= demand ? 'ok' : (wip ? 'warn' : '') },
  };
  $('flat').replaceChildren(...[
    ...st.map(x => h('div', { class: 'st' + (highlight === x.id ? ' hl' : '') }, h('h4', { text: L(x.vi, x.en) }), lang() === 'en' ? null : h('small', { lang: 'en', text: x.en }), h('small', { text: x.note }), h('div', { class: 'qs ' + q[x.id].cls, text: q[x.id].t }))),
    info ? h('div', { class: 'info', text: info }) : null,
    h('div', { class: 'info', style: 'background:#eef2f6;color:#1E3656' }, `${L('Đồng hồ', 'Clock')}: ${clock}`, starved !== null ? ` · ${L('Khoảng đóng gói thiếu đầu vào', 'Intervals packing was starved')}: ${starved}` : ''),
  ].filter(Boolean));
  setKpis([
    { l: L('Sẵn sàng giao', 'Ready to ship'), v: `${done}/${demand}`, cls: done >= demand ? 'ok' : '' },
    { l: L('Chờ đóng gói', 'Waiting to pack'), v: String(wip), cls: wip ? 'warn' : '' },
    ...(starved !== null ? [{ l: L('Thiếu đầu vào', 'Starved'), v: String(starved), cls: starved ? 'warn' : 'ok' }] : []),
    { l: L('Giờ', 'Time'), v: clock },
  ]);
}

// ---------------------------------------------------------------- choice widget
function choice(inter, onAnswer, { blocked = [] } = {}) {
  const wrap = h('div', { class: 'interaction', role: 'group', 'aria-label': inter.prompt });
  wrap.append(h('p', { class: 'prompt', text: inter.prompt }));
  const btns = inter.options.map((o, i) => h('button', { class: 'opt', type: 'button', 'data-key': String(i + 1), 'aria-pressed': 'false',
    onclick: () => {
      const ok = o.id === inter.correct;
      btns.forEach(b => b.classList.remove('ok', 'bad', 'blocked'));
      btns.forEach(b => b.setAttribute('aria-pressed', 'false'));
      const b = btns[i]; b.setAttribute('aria-pressed', 'true');
      b.classList.add(ok ? 'ok' : (blocked.includes(o.id) ? 'blocked' : 'bad'));
      b.querySelector('.tag').textContent = ok ? L('Đúng', 'Correct') : (blocked.includes(o.id) ? L('Bị chặn', 'Blocked') : L('Chưa đúng', 'Not quite'));
      recordAnswer(inter.id, o.id, ok);
      onAnswer(o.id, ok);
    } }, h('span', { class: 'key', text: /^[A-Z]$/.test(o.id) ? o.id : String(i + 1) }), h('span', { text: o.text }), h('span', { class: 'tag' })));
  wrap.append(...btns);
  return wrap;
}

// ---------------------------------------------------------------- steps
function renderIntro(s) {
  showLine({ upstream: 0, wip: 20, done: 40, clock: '10:00', starved: 2, info: L('Ảnh chụp lúc 10:00: lắp ráp đã làm 60 pack.', 'Snapshot at 10:00: assembly has built 60 packs.') });
  setKpis([{ l: L('Đã lắp ráp', 'Assembled'), v: '60' }, { l: L('Sẵn sàng giao', 'Ready to ship'), v: '40/50', cls: 'warn' }, { l: L('Chờ đóng gói', 'Waiting to pack'), v: '20', cls: 'warn' }, { l: L('Giờ', 'Time'), v: '10:00' }]);
  $('interaction').append(choice(s.interaction, (id, ok) => {
    fb.cheer = ok; fb(ok ? 'ok' : 'bad', ok ? L('Chính xác', 'Exactly') : L('Xem lại số liệu', 'Check the numbers again'), s.interaction.feedback[id]);
    if (ok) { complete('intro'); S.scene?.cheer(); }
  }));
}

function markCondition(i) {
  if (step().id !== 'value') return;
  S.valueSeen.add(i);
  document.querySelectorAll('.checklist li').forEach((li, k) => li.classList.toggle('seen', S.valueSeen.has(k)));
  fb('info', `${L('Điều kiện', 'Condition')} ${i + 1}`, step().checklist[i]);
}
function renderValue(s) {
  showLine({ upstream: 0, wip: 0, done: 0, clock: '09:00', highlight: 'pack' });
  S.scene?.highlight('pack');
  const list = h('ol', { class: 'checklist', 'aria-label': L('Sáu điều kiện sẵn sàng giao', 'Six conditions to be ready to ship') },
    ...s.checklist.map((t, i) => h('li', { tabindex: '0', role: 'button', class: S.valueSeen.has(i) ? 'seen' : '', onclick: () => markCondition(i), onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); markCondition(i); } } }, h('span', { class: 'n', text: String(i + 1) }), t)));
  $('interaction').append(h('p', { class: 'prompt', text: L('Sáu điều kiện để một pack được tính là sẵn sàng giao', 'Six conditions for a pack to count as ready to ship') }), list,
    choice(s.interaction, (id, ok) => {
      fb(ok ? 'ok' : 'bad', ok ? L('Đủ sáu điều kiện', 'All six conditions met') : L('Chưa đủ điều kiện', 'Conditions not met'), s.interaction.feedback[id]);
      if (ok) complete('value');
    }));
}

const TRAY_INFO = () => L('Khay T-01 · Lô cell C-2611 · Bin B2 · Serial X-0001 → X-0010', 'Tray T-01 · Cell lot C-2611 · Bin B2 · Serial X-0001 → X-0010');
function renderStream(s) {
  showLine({ upstream: 0, wip: 0, done: 0, clock: '09:00', info: TRAY_INFO() });
  S.streamParts = {};
  const inter = s.interaction;
  const groups = inter.parts.map((p) => {
    const g = h('div', { class: 'interaction', role: 'group', 'aria-label': p.prompt }, h('p', { class: 'prompt', text: p.prompt }));
    const btns = p.options.map((o) => h('button', { class: 'opt', type: 'button', onclick: () => {
      const ok = o.id === p.correct; S.streamParts[p.id] = ok;
      btns.forEach(b => b.classList.remove('ok', 'bad')); btns[p.options.indexOf(o)].classList.add(ok ? 'ok' : 'bad');
      recordAnswer(`${inter.id}.${p.id}`, o.id, ok);
      if (ok && p.id === 'product') S.scene?.showFlows({ product: true, info: !!S.streamParts.info });
      if (ok && p.id === 'info') { S.scene?.showFlows({ product: true, info: true }); S.scene?.sendKanban(); }
      const all = inter.parts.every(x => S.streamParts[x.id]);
      if (all) { fb('ok', L('Hai luồng đã đúng hướng', 'Both flows point the right way'), inter.feedbackOk); complete('stream'); }
      else if (!ok) fb('bad', null, inter.feedbackWrong);
      else $('feedback').replaceChildren();
    } }, h('span', { class: 'key', text: o.id === 'fwd' ? '→' : '←' }), h('span', { text: o.text }), h('span', { class: 'tag' })));
    g.append(...btns); return g;
  });
  const trace = h('ol', { class: 'checklist', 'aria-live': 'polite' });
  const traceBtn = h('button', { class: 'btn', type: 'button', onclick: async () => {
    traceBtn.disabled = true; traceBtn.dataset.used = '1'; trace.replaceChildren();
    const lines = [
      ['cell', L('Cấp cell: lấy khay cell Bin B2, lô C-2611 (FIFO, còn hạn lưu kho).', 'Cell supply: take the Bin B2 tray, lot C-2611 (FIFO, within storage life).')],
      ['assy', L('Hàn/lắp ráp: 10 pack nhận serial X-0001 → X-0010, gắn với lô cell.', 'Welding/assembly: 10 packs get serials X-0001 → X-0010, linked to the cell lot.')],
      ['eol', L('EOL test: cách điện, điện áp, BMS. Cả 10 pack đạt.', 'EOL test: insulation, voltage, BMS. All 10 packs pass.')],
      ['pack', L('Đóng gói: dán nhãn pin lithium, kiểm SOC, đóng thùng.', 'Packing: lithium battery label, SOC check, cartoning.')],
    ];
    S.scene?.playInterval({ assembled: 10, handed: 10, packed: 10 });
    for (const [id, t] of lines) {
      S.scene?.highlight(id);
      showLine({ upstream: 0, wip: 0, done: id === 'pack' ? 10 : 0, demand: 50, clock: '09:00', highlight: id, info: TRAY_INFO() });
      trace.append(h('li', { class: 'seen' }, h('span', { class: 'n', text: String(trace.children.length + 1) }), t));
      await wait(S.reduced ? 50 : 900);
    }
    traceBtn.disabled = false;
  } }, L('▶ Theo dõi khay T-01 qua chuyền', '▶ Follow tray T-01 through the line'));
  traceBtn.dataset.role = 'trace';
  $('interaction').append(traceBtn, trace, ...groups);
}

// ---- Bài 3 · Flow: V1 playback
function v1Table(rows, upto) {
  const tb = h('tbody', {}, ...rows.map((r, i) => h('tr', { class: i > upto ? 'pending' : (r.starved ? 'starved' : '') },
    h('td', { text: r.label }), h('td', { text: i > upto ? '–' : r.assembled }), h('td', { text: i > upto ? '–' : r.handed }),
    h('td', { text: i > upto ? '–' : r.packed }), h('td', { text: i > upto ? '–' : r.wip }))));
  const t = V1.metrics;
  const foot = upto >= rows.length - 1 ? h('tfoot', {}, h('tr', {}, h('td', { text: L('Tổng', 'Total') }), h('td', { text: t.assembled }), h('td', { text: t.handed }), h('td', { text: t.packed }), h('td', { text: L(`${t.waitingAtDeadline} lúc 10:00`, `${t.waitingAtDeadline} at 10:00`) }))) : null;
  return h('div', { class: 'table-wrap' }, h('table', { class: 'sim' },
    h('caption', { class: 'meta', style: 'caption-side:bottom;padding:6px', text: L('V1 · Bàn giao lô cố định 30 pack. Đơn vị: pack.', 'V1 · Fixed 30-pack batch hand-off. Unit: packs.') }),
    simHead(), tb, foot));
}
const simHead = () => h('thead', {}, h('tr', {}, ...[L('Khoảng', 'Interval'), L('Lắp ráp', 'Assembled'), L('Bàn giao', 'Handed off'), L('Đóng gói', 'Packed'), L('Tồn chờ', 'Waiting')].map(t => h('th', { text: t }))));
function lineAtV1(k) {
  const r = V1.rows[k];
  const starved = V1.rows.slice(0, k + 1).filter(x => x.starved).length;
  showLine({ upstream: r.waitingUpstream, wip: r.wip, done: r.done, clock: r.label.split('–')[1], starved,
    info: r.handed ? L(`Bàn giao lô ${r.handed} pack lúc mở khoảng ${r.label.split('–')[0]}`, `Batch of ${r.handed} packs handed off at ${r.label.split('–')[0]}`) : (r.starved ? L('Đóng gói đứng chờ: chưa nhận khay nào', 'Packing is idle: no tray received yet') : null) });
}
function stopV1() { clearTimeout(S.v1.timer); S.v1.playing = false; }
function renderFlow(s) {
  S.v1.k = S.v1.played ? V1.rows.length - 1 : -1;
  const host = h('div', { class: 'interaction' });
  const tableHost = h('div');
  const q = h('div');
  const ctrl = h('div', { class: 'sim-ctrl' });
  const btnRun = h('button', { class: 'btn primary', type: 'button', 'data-role': 'run-v1', onclick: () => playV1(true) }, L('▶ Chạy vòng 1', '▶ Run round 1'));
  const btnStep = h('button', { class: 'btn', type: 'button', onclick: () => playV1(false) }, L('Từng khoảng', 'Step by step'));
  const btnReset = h('button', { class: 'btn ghost', type: 'button', onclick: () => { stopV1(); S.v1.k = -1; refresh(); } }, L('Xem lại vòng 1', 'Replay round 1'));
  ctrl.append(btnRun, btnStep, btnReset);
  host.append(ctrl, tableHost, q);
  $('interaction').append(host);

  function refresh() {
    tableHost.replaceChildren(v1Table(V1.rows, S.v1.k));
    if (S.v1.k >= 0) lineAtV1(S.v1.k); else showLine({ clock: '09:00', starved: 0, info: L('Vòng 1 chưa chạy', 'Round 1 not run yet') });
    const finished = S.v1.k >= V1.rows.length - 1;
    btnRun.disabled = btnStep.disabled = finished || S.v1.playing;
    if (finished && !q.childElementCount) {
      if (!S.done.flowSim) { S.done.flowSim = true; bridge.emit('sim.run', { variant: 'V1', packed: V1.metrics.packed, waiting: V1.metrics.waitingAtDeadline, starved: V1.metrics.starvedIntervals }); }
      S.v1.played = true;
      q.append(h('div', { class: 'result-grid' },
        h('div', { class: 'kpi warn' }, h('b', { text: '40/50' }), h('span', { text: L('Sẵn sàng giao', 'Ready to ship') })),
        h('div', { class: 'kpi warn' }, h('b', { text: '20' }), h('span', { text: L('Chờ lúc 10:00', 'Waiting at 10:00') })),
        h('div', { class: 'kpi warn' }, h('b', { text: '2' }), h('span', { text: L('Khoảng thiếu đầu vào', 'Starved intervals') }))),
        choice(s.interaction, (id, ok) => {
          const blocked = s.interaction.blocked.includes(id);
          fb.stop = blocked; fb(ok ? 'ok' : 'bad', ok ? L('Đúng hướng', 'Right direction') : (blocked ? L('Không được phép', 'Not allowed') : L('Chưa phải bước đầu tiên', 'Not the first step')), s.interaction.feedback[id]);
          if (ok) complete('flow');
        }, { blocked: s.interaction.blocked }));
    }
    if (!finished) q.replaceChildren();
  }
  S.v1.refresh = refresh;
  refresh();
}
function playV1(auto) {
  if (step().id !== 'flow' || S.v1.k >= V1.rows.length - 1) return;
  S.v1.k++;
  const r = V1.rows[S.v1.k];
  S.scene?.playInterval({ assembled: r.assembled, handed: r.handed, packed: r.packed });
  S.v1.playing = auto && S.v1.k < V1.rows.length - 1;
  S.v1.refresh();
  if (S.v1.playing) S.v1.timer = setTimeout(() => playV1(true), S.reduced ? 400 : 1700);
}

// ---- Bài 4 · Pull: decision game
function renderPull(s) {
  if (!S.pull || S.pull.over && !S.pullDone) S.pull = createPullGame(SCENARIOS.V2, 3);
  const host = h('div', { class: 'interaction' });
  $('interaction').append(host);
  if (S.pullDone && S.pull.over === false && S.pullMetrics) { showCompare(host, true); return; }
  drawGame(host, s);
}
function lineAtPull() {
  const g = S.pull, v = pullView(g);
  const last = g.rows[g.rows.length - 1];
  const clock = last ? last.label.split('–')[1] : '09:00';
  showLine({ upstream: 0, wip: g.wip, done: g.done, clock, signal: v.signal, starved: g.rows.filter(r => r.starved).length,
    info: v.event ? L('⚠ Cell rơi tại khu cấp cell — đồng hồ mô phỏng tạm dừng', '⚠ Cell dropped at cell supply — simulation clock paused') : (v.signal ? L(`Kanban: 1 khay · ${v.signal} pack (Đóng gói → Lắp ráp)`, `Kanban: 1 tray · ${v.signal} packs (Packing → Assembly)`) : L('Không còn tín hiệu', 'No more signal')) });
}
function drawGame(host, s) {
  const g = S.pull, v = pullView(g);
  lineAtPull();
  if (v.event) { S.scene?.dropCell(); S.guide?.react('surprised', L('Ối! Có cell rơi. Bạn làm gì?', 'Oops! A cell fell. What do you do?')); }
  host.replaceChildren();
  if (g.over) return showCompare(host, false);
  host.append(...[
    h('div', { class: 'game-status' },
      h('div', { class: 'kpi' }, h('b', { text: v.label }), h('span', { text: L('Khoảng', 'Interval') })),
      h('div', { class: 'kpi' + (v.remaining ? '' : ' ok') }, h('b', { text: `${v.remaining}` }), h('span', { text: L('Còn thiếu', 'Still needed') })),
      h('div', { class: 'kpi' }, h('b', { text: `${v.done}/50` }), h('span', { text: L('Đã đóng gói', 'Packed') }))),
    v.signal ? h('div', { class: 'signal' }, L('🟨 Tín hiệu: 1 khay · ', '🟨 Signal: 1 tray · '), String(v.signal), ' pack') : h('div', { class: 'signal none' }, L('Không có tín hiệu mới', 'No new signal')),
    v.event ? h('div', { class: 'alert', role: 'alert' }, '⚠ ', s.eventText) : null,
    h('p', { class: 'prompt', text: L('Bạn chọn hành động nào? (phím 1–4)', 'Which action do you choose? (keys 1–4)') }),
  ].filter(Boolean));

  const acts = h('div', { class: 'actions' }, ...s.actions.map(a => h('button', { class: 'opt', type: 'button', 'data-key': a.key, onclick: () => decide(a.id, host, s) },
    h('span', { class: 'key', text: a.key }), h('span', { text: a.text }), h('span', { class: 'tag' }))));
  host.append(acts);
}
function decide(action, host, s) {
  const before = pullView(S.pull);
  const r = pullDecide(S.pull, action);
  const point = before.pointId || 'other';
  bridge.emit('decision.made', { point, ok: r.ok, code: r.code });
  recordAnswer(`pull.${point === 'other' ? 'i' + before.i : point}`, action, r.ok);
  S.pull = r.state;
  const text = s.feedback[r.code] || s.feedback.wrong;
  if (!r.ok) {
    fb.stop = r.code === 'unsafe_continue';
    fb('bad', r.code === 'unsafe_continue' ? L('An toàn trước', 'Safety first') : L('Chưa đúng', 'Not quite'), text);
    const btn = [...host.querySelectorAll('.opt')].find(b => b.dataset.key === s.actions.find(a => a.id === action).key);
    if (btn) { btn.classList.add(r.code === 'unsafe_continue' ? 'blocked' : 'bad'); btn.querySelector('.tag').textContent = r.code === 'unsafe_continue' ? L('Bị chặn', 'Blocked') : L('Thử lại', 'Try again'); }
    return;
  }
  fb('ok', null, text);
  if (r.code === 'supplied') {
    const row = S.pull.rows[S.pull.rows.length - 1];
    S.scene?.playInterval({ assembled: row.assembled, handed: row.handed, packed: row.packed, kanban: true });
  }
  if (r.code === 'quarantined') S.scene?.quarantineCell();
  if (S.pull.over) {
    S.pullMetrics = pullMetrics(S.pull);
    bridge.emit('sim.run', { variant: 'V2', packed: S.pullMetrics.packed, waiting: S.pullMetrics.waitingAtDeadline, starved: S.pullMetrics.starvedIntervals });
    if (S.pullMetrics.mandatoryCleared) { S.pullDone = true; complete('pull'); S.scene?.cheer(); }
  }
  setTimeout(() => { if (step().id === 'pull') drawGame(host, s); }, S.reduced || r.code !== 'supplied' ? 0 : 300);
}
function showCompare(host, resumed) {
  const m2 = S.pullMetrics || V2.metrics, m1 = V1.metrics;
  showLine({ upstream: 0, wip: m2.waitingAtDeadline, done: m2.packed, clock: '10:00', starved: m2.starvedIntervals, info: L('Vòng 2 hoàn tất', 'Round 2 complete') });
  const row = (l, a, b) => h('tr', {}, h('td', { text: l }), h('td', { text: a }), h('td', { text: b }));
  host.replaceChildren(
    h('p', { class: 'prompt', text: L('So sánh hai vòng (cùng nhu cầu và năng lực tối đa)', 'Compare the two rounds (same demand and maximum capacity)') }),
    h('div', { class: 'table-wrap' }, h('table', { class: 'sim' },
      h('thead', {}, h('tr', {}, h('th', { text: L('Kết quả', 'Result') }), h('th', { text: L('V1 · Lô cố định', 'V1 · Fixed batch') }), h('th', { text: L('V2 · Theo tín hiệu', 'V2 · On signal') }))),
      h('tbody', {}, row(L('Pack sẵn sàng giao đúng hạn', 'Packs ready to ship on time'), `${m1.packed}/50`, `${m2.packed}/50`),
        row(L('Đã bàn giao, còn chờ lúc 10:00', 'Handed off, still waiting at 10:00'), String(m1.waitingAtDeadline), String(m2.waitingAtDeadline)),
        row(L('Khoảng đóng gói thiếu đầu vào', 'Intervals packing was starved'), String(m1.starvedIntervals), String(m2.starvedIntervals))))),
    h('p', { class: 'meta', text: L('Hai vòng thay đổi đồng thời lượng lắp ráp và quy tắc bàn giao, nên kết quả minh họa tác động kết hợp. 20 pack chờ ở V1 cũng là tồn pin trong khu vực: giảm WIP vừa là Lean vừa là an toàn.', 'The two rounds change both the assembly quantity and the hand-off rule, so the result shows their combined effect. The 20 packs waiting in V1 are also battery stock in the area: cutting WIP is both Lean and safer.') }),
    h('button', { class: 'btn ghost', type: 'button', onclick: () => { S.pull = createPullGame(SCENARIOS.V2, 3); S.scene?.resetEvent(); drawGame(host, step()); $('feedback').replaceChildren(); } }, L('↺ Chơi lại vòng 2', '↺ Replay round 2')));
  if (resumed) fb('info', L('Bạn đã hoàn thành bài này', 'You have completed this lesson'), L('Có thể chơi lại vòng 2 hoặc tiếp tục.', 'You can replay round 2 or continue.'));
}

// ---- Bài 5 · Perfection
function renderPerfection(s) {
  const m2 = S.pullMetrics || V2.metrics;
  showLine({ upstream: 0, wip: m2.waitingAtDeadline, done: m2.packed, clock: '10:00', starved: m2.starvedIntervals, info: L('Thử nghiệm đề xuất: đổi quy tắc bàn giao giữa EOL và đóng gói', 'Proposed trial: change the hand-off rule between EOL and packing') });
  const inter = s.interaction;
  const group = (name, legend) => h('fieldset', { class: 'metric-group' }, h('legend', { text: legend }),
    ...inter.options.map(o => h('label', { class: 'radio' }, h('input', { type: 'radio', name, value: o.id }), h('span', { text: o.text }))));
  const g1 = group('primary', inter.primaryPrompt), g2 = group('secondary', inter.secondaryPrompt);
  const btn = h('button', { class: 'btn primary', type: 'button', onclick: () => {
    const p = g1.querySelector('input:checked')?.value, q = g2.querySelector('input:checked')?.value;
    if (!p || !q) return fb('info', null, L('Chọn một chỉ số chính và một chỉ số bổ sung.', 'Choose one primary and one supporting measure.'));
    const ok = p === inter.primaryCorrect && inter.secondaryCorrect.includes(q);
    recordAnswer(inter.id, `${p}+${q}`, ok);
    if (ok) { fb('ok', L('Cách đo hợp lý', 'Sound measurement'), inter.feedback.ok + ' ' + s.closing); complete('perfection'); return; }
    const msg = (p === 'assembled' || q === 'assembled') ? inter.feedback.assembled : (p !== inter.primaryCorrect ? inter.feedback.primary : inter.feedback.secondary);
    fb('bad', L('Xem lại cách đo', 'Rethink the measures'), msg);
  } }, L('Kiểm tra lựa chọn', 'Check my choice'));
  $('interaction').append(g1, g2, btn);
}

// ---- Part 1 · Theory
function theoryLine(extra = {}) {
  showLine({ upstream: 0, wip: 0, done: 0, clock: '09:00', ...extra });
  const t = S.steps.filter(x => x.part === 1);
  setKpis([{ l: L('Phần 1 · Lý thuyết', 'Part 1 · Theory'), v: `${t.filter(x => S.done[x.id]).length}/${t.length}` }, { l: L('Thời lượng', 'Duration'), v: L('~15 phút', '~15 min') }, { l: L('Mô hình', 'Model'), v: 'G.T.V.T' }]);
}
function stopDemo() { clearTimeout(S.demoTimer); S.demoTimer = 0; }
function showIllustration(visualId, caption, progress) {
  S.visual = mountVisual($('illusFrame'), visualId, { reduced: S.reduced });
  $('illusCap').replaceChildren(h('b', { text: L('Minh họa · ', 'Illustration · ') }), caption);
  $('illusProg').textContent = progress || '';
}
function renderCard(card) {
  const el = h('article', { class: 'tcard' }, h('h3', { class: 'card-title', text: card.title }));
  if (card.lead) el.append(h('p', { class: 'clead', text: card.lead }));
  if (card.groups) el.append(h('div', { class: 'groups' }, ...card.groups.map(g => h('div', { class: 'grp ' + g.kind }, h('i'), h('div', {}, h('b', { text: g.name }), h('span', { text: g.text }), h('small', { text: L('Ví dụ: ', 'Example: ') + g.ex }))))));
  if (card.compare) el.append(h('div', { class: 'cmp' }, ...card.compare.map(c => h('div', { class: c.kind }, h('b', { text: c.label }), h('ul', {}, ...c.points.map(p => h('li', { text: p })))))));
  if (card.steps) el.append(h('div', { class: 'steps3' }, ...card.steps.map(x => h('div', {}, h('b', { text: `${x.n}. ${x.t}` }), h('span', { text: x.d })))));
  if (card.recap) el.append(h('div', { class: 'recap' }, ...card.recap.map((x, i) => h('div', {}, h('span', { class: 'n', text: String(i + 1) }), h('div', {}, h('b', { text: x.t }), h('span', { text: x.d }))))));
  if (card.principles) {
    const detail = h('div', { class: 'pr-detail', 'aria-live': 'polite' });
    const btns = card.principles.map((p, i) => h('button', { class: 'pr', type: 'button', onclick: () => pick(i) },
      h('span', { class: 'n', text: String(i + 1) }), h('b', { text: p.en }), lang() === 'en' ? null : h('small', { text: p.vi })));
    const pick = (i) => {
      const p = card.principles[i];
      btns.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
      detail.replaceChildren(h('b', { text: p.q }), h('br'), p.text);
      S.visual?.setPrinciple(p.id, p.q);
    };
    el.append(h('div', { class: 'pr-cycle' }, ...btns), detail);
    setTimeout(() => pick(0), 0);
  }
  if (card.bullets) el.append(h('ul', { class: 'tbullets' }, ...card.bullets.map(b => h('li', { text: b }))));
  if (card.example) el.append(h('div', { class: 'box-ex' }, h('span', { 'aria-hidden': 'true', text: '💡' }), h('div', {}, h('b', { text: L('Ví dụ đời thường', 'Everyday example') }), card.example)));
  if (card.onLine) el.append(h('div', { class: 'box-line' }, h('span', { 'aria-hidden': 'true', text: '🔋' }), h('div', {}, h('b', { text: L('Trên chuyền của mình', 'On our line') }), card.onLine)));
  if (card.terms?.length) {
    const wrap = h('div', { class: 'terms' }, h('span', { class: 'meta', text: L('Từ khóa (bấm để xem nghĩa):', 'Key terms (click for the meaning):') }));
    let open = null;
    const def = h('p', { class: 'term-def', hidden: true });
    card.terms.forEach(t => {
      const b = h('button', { class: 'term', type: 'button', 'aria-expanded': 'false', onclick: () => {
        const same = open === b;
        wrap.querySelectorAll('.term').forEach(x => x.setAttribute('aria-expanded', 'false'));
        if (same) { open = null; def.hidden = true; return; }
        open = b; b.setAttribute('aria-expanded', 'true'); def.hidden = false; def.replaceChildren(h('b', { text: t.t + ': ' }), t.d);
      } }, t.t);
      wrap.append(b);
    });
    wrap.append(def); el.append(wrap);
  }
  if (card.source) el.append(h('p', { class: 'src meta' }, L('Nguồn: ', 'Source: '), h('a', { href: card.source.url, target: '_blank', rel: 'noopener', text: card.source.text })));
  return el;
}
function renderTheory(s) {
  S.cardIdx ??= {}; S.cardSeen ??= {};
  const n = s.cards.length;
  const host = h('div', { class: 'interaction' });
  if (s.goal) host.append(h('p', { class: 'lgoal' }, h('b', { text: L('🎯 Sau mục này bạn sẽ: ', '🎯 After this topic you will: ') }), s.goal));
  const cardHost = h('div');
  const pager = h('div', { class: 'pager' });
  const checkHost = h('div', { class: 'interaction check-area' });
  host.append(cardHost, pager, checkHost);
  $('interaction').append(host);
  $('btnReplay').onclick = () => S.visual?.replay();
  $('illusFrame').onclick = () => { if (matchMedia('(max-width: 900px)').matches) $('illusFrame').classList.toggle('zoom'); };

  const draw = () => {
    const i = S.cardIdx[s.id] ?? 0;
    S.cardSeen[s.id] = Math.max(S.cardSeen[s.id] ?? 0, i);
    const card = s.cards[i];
    showIllustration(card.visual, card.title, n > 1 ? `${L('Thẻ', 'Card')} ${i + 1}/${n}` : '');
    cardHost.replaceChildren(renderCard(card));
    const prev = h('button', { class: 'btn ghost', type: 'button', disabled: i === 0, onclick: () => { S.cardIdx[s.id] = i - 1; draw(); } }, L('‹ Thẻ trước', '‹ Previous card'));
    const next = h('button', { class: 'btn', type: 'button', disabled: i >= n - 1, onclick: () => { S.cardIdx[s.id] = i + 1; draw(); $('panel').scrollTop = 0; } }, L('Thẻ tiếp ›', 'Next card ›'));
    const dots = h('span', { class: 'dots', 'aria-label': L(`Thẻ ${i + 1} trên ${n}`, `Card ${i + 1} of ${n}`) }, ...s.cards.map((_, k) => h('i', { class: k === i ? 'on' : (k <= S.cardSeen[s.id] ? 'seen' : '') })));
    pager.replaceChildren(prev, dots, next);
    pager.hidden = n < 2;
    const unlocked = S.cardSeen[s.id] >= n - 1 || S.done[s.id];
    if (unlocked && !checkHost.dataset.drawn) { checkHost.dataset.drawn = '1'; checkHost.replaceChildren(); drawCheck(s, checkHost); }
    else if (!unlocked) checkHost.replaceChildren(h('p', { class: 'meta', text: L(`Xem hết ${n} thẻ để mở câu hỏi nhanh.`, `View all ${n} cards to unlock the quick question.`) }));
  };
  draw();
}
function drawDemo(s, host) {
  stopDemo();
  if (s.id === 't-flowpull') {
    const play = (rows, kanban, label) => {
      stopDemo(); let k = 0;
      const tick = () => {
        const r = rows[k];
        S.scene?.playInterval({ assembled: r.assembled, handed: r.handed, packed: r.packed, kanban });
        const starved = rows.slice(0, k + 1).filter(x => x.starved).length;
        theoryLine({ upstream: r.waitingUpstream ?? 0, wip: r.wip, done: r.done, clock: r.label.split('–')[1], starved, info: `${label} · ${r.label}` });
        setKpis([{ l: L('Sẵn sàng giao', 'Ready to ship'), v: `${r.done}/50`, cls: r.done >= 50 ? 'ok' : '' }, { l: L('Chờ đóng gói', 'Waiting to pack'), v: String(r.wip), cls: r.wip ? 'warn' : '' }, { l: L('Thiếu đầu vào', 'Starved'), v: String(starved), cls: starved ? 'warn' : 'ok' }, { l: L('Giờ', 'Time'), v: r.label.split('–')[1] }]);
        if (++k < rows.length) S.demoTimer = setTimeout(tick, S.reduced ? 300 : 1300);
      };
      tick();
    };
    host.append(
      h('button', { class: 'btn', type: 'button', onclick: () => play(V1.rows, false, L('Đẩy theo lô 30 pack', 'Push in 30-pack batches')) }, L('▶ Minh họa đẩy theo lô', '▶ Show push in batches')),
      h('button', { class: 'btn', type: 'button', onclick: () => play(V2.rows, true, L('Kéo theo tín hiệu 10 pack', 'Pull on a 10-pack signal')) }, L('▶ Minh họa kéo theo tín hiệu', '▶ Show pull on signal')));
  }
  if (s.id === 't-jidoka') {
    host.append(h('button', { class: 'btn', type: 'button', onclick: () => {
      S.scene?.resetEvent(); S.scene?.dropCell();
      theoryLine({ info: L('⚠ Cell rơi: DỪNG – chưa cấp tiếp', '⚠ Cell dropped: STOP – do not supply') });
      S.demoTimer = setTimeout(() => { S.scene?.quarantineCell(); theoryLine({ info: L('Cell đã vào thùng cách ly · đã báo Line Leader', 'Cell is in the quarantine bin · Line Leader informed') }); }, S.reduced ? 400 : 2200);
    } }, L('▶ Minh họa: cell rơi → dừng – cách ly – báo', '▶ Show: dropped cell → stop – quarantine – report')));
  }
  host.hidden = !host.childElementCount;
}
function drawCheck(s, host) {
  const c = s.check;
  const already = !!S.done[s.id];
  host.replaceChildren();
  if (already) host.append(h('div', { class: 'fb info' }, h('strong', { text: L('Đã hoàn thành mục này', 'Topic completed') }), L('Bạn có thể làm lại câu kiểm tra để ôn.', 'You can redo the question to review.')));
  if (c.type === 'choice') {
    host.append(choice(c, (id, ok) => {
      fb.cheer = ok; fb.stop = (c.blocked || []).includes(id);
      fb(ok ? 'ok' : 'bad', ok ? L('Chính xác', 'Exactly') : ((c.blocked || []).includes(id) ? L('Không được phép', 'Not allowed') : L('Chưa đúng', 'Not quite')), c.feedback[id]);
      if (ok) complete(s.id);
    }, { blocked: c.blocked || [] }));
  }
  if (c.type === 'ack') {
    host.append(h('button', { class: 'btn primary', type: 'button', onclick: () => { complete(s.id); fb('ok', null, L('Tuyệt! Bấm Tiếp tục để làm bài kiểm tra lý thuyết.', 'Great! Click Continue to take the theory test.')); } }, '✓ ' + c.prompt));
  }
  if (c.type === 'classify') {
    const state = {};
    const rows = c.items.map(it => {
      const why = h('p', { class: 'why' });
      const btns = c.classes.map(cl => h('button', { class: 'cls-btn', type: 'button', 'aria-pressed': 'false', onclick: () => {
        const ok = cl.id === it.correct; state[it.id] = ok;
        btns.forEach(b => { b.setAttribute('aria-pressed', 'false'); b.classList.remove('ok', 'bad'); });
        const b = btns[c.classes.indexOf(cl)]; b.setAttribute('aria-pressed', 'true'); b.classList.add(ok ? 'ok' : 'bad');
        why.textContent = ok ? it.why : L('Chưa đúng, thử nhóm khác.', 'Not quite, try another bin.');
        why.className = 'why ' + (ok ? 'ok' : 'bad');
        recordAnswer(`${c.id}.${it.id}`, cl.id, ok);
        const n = c.items.filter(x => state[x.id]).length;
        if (n === c.items.length) { fb.cheer = true; fb('ok', L('Phân loại đúng cả 6', 'All 6 sorted correctly'), L('VA làm tốt, NNVA giữ và chống sai, NVA giảm dần.', 'Do VA well, keep and mistake-proof NNVA, reduce NVA.')); complete(s.id); }
        else fb('info', null, L(`Đã đúng ${n}/${c.items.length}.`, `${n}/${c.items.length} correct so far.`));
      } }, cl.text));
      return h('div', { class: 'cls-row' }, h('p', { class: 'cls-text', text: it.text }), h('div', { class: 'cls-btns', role: 'group', 'aria-label': it.text }, ...btns), why);
    });
    host.append(h('p', { class: 'prompt', text: c.prompt }), ...rows);
  }
  if (c.type === 'order') {
    let seq = [];
    const seqEl = h('ol', { class: 'seq', 'aria-live': 'polite' });
    const btns = c.items.map(it => h('button', { class: 'opt', type: 'button', onclick: (e) => {
      if (seq.includes(it.id)) return;
      seq.push(it.id); e.currentTarget.disabled = true;
      seqEl.append(h('li', { text: it.text }));
      if (seq.length === c.items.length) {
        const ok = seq.join() === c.correctOrder.join();
        recordAnswer(c.id, seq.join('>'), ok);
        if (ok) { fb.cheer = true; fb('ok', L('Chính xác', 'Exactly'), c.feedbackOk); complete(s.id); }
        else { fb('bad', L('Chưa đúng thứ tự', 'Wrong order'), c.feedbackWrong); }
      }
    } }, h('span', { class: 'key', text: '+' }), h('span', { text: it.text })));
    const reset = h('button', { class: 'btn ghost', type: 'button', onclick: () => { seq = []; seqEl.replaceChildren(); btns.forEach(b => { b.disabled = false; }); $('feedback').replaceChildren(); } }, L('↺ Làm lại', '↺ Start over'));
    host.append(h('p', { class: 'prompt', text: c.prompt }), ...btns, h('p', { class: 'meta', text: L('Thứ tự bạn chọn:', 'Your order:') }), seqEl, reset);
  }
}

// ---- Quizzes (theory = Part 1 gate, final = Part 2 assessment). Both graded on the server (E1).
const QUIZ_META = {
  theory: { practiceFile: './content/quiz-theory.practice.json', doneId: 't-quiz',
            passText: () => L('Bạn đã đạt Phần 1. Phần 2 · Mô phỏng đã mở.', 'You passed Part 1. Part 2 · Simulation is now open.'),
            mustText: () => L('Cần đúng cả 2 câu an toàn (câu 2 và câu 10). ', 'Both safety questions (2 and 10) must be correct. '),
            minText: () => L('Cần ít nhất 8/10 câu (80%). ', 'You need at least 8/10 (80%). ') },
  final: { practiceFile: './content/quiz.practice.json', doneId: 'quiz',
           passText: () => L('Bạn đã đạt yêu cầu Awareness.', 'You have met the Awareness requirement.'),
           mustText: () => L('Cần đúng cả câu 3 (Flow) và câu 4 (Pull). ', 'Questions 3 (Flow) and 4 (Pull) must both be correct. '),
           minText: () => L('Cần ít nhất 5/6 câu. ', 'You need at least 5/6. ') },
};
async function renderQuiz(s) {
  const part = s.quizPart || 'final';
  const Q = S.quizzes[part];
  if (part === 'final') {
    const e = EV.metrics;
    showLine({ upstream: 0, wip: e.waitingAtDeadline, done: e.packed, demand: e.demand, clock: '14:00', starved: e.starvedIntervals, info: L('Chuyền B · mã Y · khay 8 pack · bàn giao lô 24 pack', 'Line B · model Y · 8-pack trays · 24-pack batch hand-off') });
  } else theoryLine();
  const host = h('div', { class: 'interaction' }, h('p', { class: 'meta', text: L('Đang tải câu hỏi…', 'Loading questions…') }));
  $('interaction').append(host);
  if (!Q.data) {
    try {
      if (!S.apiOk) throw new Error('offline');
      Q.data = await api.quiz(part, lang()); Q.practice = false;
    } catch {
      try { Q.raw = await (await fetch(QUIZ_META[part].practiceFile, { cache: 'no-cache' })).json(); Q.data = localizeQuiz(Q.raw, lang()); Q.practice = true; }
      catch { host.replaceChildren(h('div', { class: 'fb bad' }, L('Không tải được bài kiểm tra. Liên hệ trainer.', 'Could not load the test. Please contact your trainer.'))); return; }
    }
  }
  drawQuiz(host, part);
}
function evalTable() {
  return h('div', { class: 'table-wrap' }, h('table', { class: 'sim' },
    simHead(),
    h('tbody', {}, ...EV.rows.map(r => h('tr', { class: r.starved ? 'starved' : '' }, h('td', { text: r.label }), h('td', { text: r.assembled }), h('td', { text: r.handed }), h('td', { text: r.packed }), h('td', { text: r.wip })))),
    h('caption', { class: 'meta', style: 'caption-side:bottom;padding:6px', text: L('Nhật ký Chuyền B. Đơn vị: pack.', 'Line B log. Unit: packs.') })));
}
function drawQuiz(host, part) {
  const Q = S.quizzes[part], M = QUIZ_META[part];
  const d = Q.data, res = Q.result;
  host.replaceChildren(...[h('div', { class: 'scenario', text: d.scenario }), part === 'final' ? evalTable() : null].filter(Boolean));
  if (Q.practice) host.append(h('div', { class: 'fb info' }, h('strong', { text: L('Chế độ luyện tập', 'Practice mode') }), L('Không có server Lean Academy nên bài được chấm trên máy và không ghi nhận chứng nhận.', 'No Lean Academy server, so the test is graded on this device and does not count towards certification.')));
  const form = h('form', { class: 'interaction', onsubmit: (e) => { e.preventDefault(); submitQuiz(host, part); } });
  d.questions.forEach((q, i) => {
    const pr = res?.perQuestion.find(p => p.id === q.id);
    const fs = h('fieldset', { class: 'q' + (q.mandatory ? ' must' : '') + (pr ? (pr.correct ? ' correct' : ' wrong') : '') },
      h('legend', {}, `${L('Câu', 'Question')} ${i + 1} · ${q.principle}`, q.mandatory ? h('span', { class: 'must-tag', text: L('Bắt buộc', 'Required') }) : null),
      h('p', { class: 'qh', text: q.prompt }),
      ...q.options.map(o => h('label', { class: 'radio' }, h('input', { type: 'radio', name: part + '-' + q.id, value: o.id, checked: Q.answers[q.id] === o.id, disabled: !!res, onchange: () => { Q.answers[q.id] = o.id; } }), h('span', {}, h('b', { text: o.id + '. ' }), o.text))),
      pr ? h('p', { class: 'exp' }, h('b', { text: pr.correct ? L('Đúng. ', 'Correct. ') : L(`Đáp án ${pr.answer}. `, `Answer: ${pr.answer}. `) }), pr.explainI18n?.[lang()] || pr.explain) : null);
    form.append(fs);
  });
  const left = d.passRule.maxAttempts - Q.attempts;
  if (!res) form.append(h('button', { class: 'btn primary', type: 'submit' }, L('Nộp bài', 'Submit')));
  host.append(form);
  if (res) {
    host.append(h('div', { class: 'fb ' + (res.passed ? 'ok' : 'bad') },
      h('strong', { text: res.passed ? `${L('Đạt', 'Passed')} · ${res.correct}/${res.total}` : `${L('Chưa đạt', 'Not passed')} · ${res.correct}/${res.total}` }),
      res.passed ? M.passText() : (!res.mandatoryOk ? M.mustText() : M.minText()),
      !res.passed && res.reviewLessons.length ? h('span', {}, L(' Ôn lại: ', ' Review: '), ...res.reviewLessons.map(l => h('button', { class: 'chip-btn', type: 'button', onclick: () => go(stepIndex(l), { fromCaptain: true }) }, S.steps[stepIndex(l)].chip))) : null));
    if (!res.passed && left > 0) host.append(h('button', { class: 'btn', type: 'button', 'data-role': 'retry', onclick: () => { Q.result = null; Q.answers = {}; drawQuiz(host, part); } }, L(`Làm lại (còn ${left} lần)`, `Try again (${left} left)`)));
    if (!res.passed && left <= 0) host.append(h('div', { class: 'fb info', text: L('Đã hết lượt làm bài. Liên hệ trainer để được hướng dẫn thêm.', 'No attempts left. Please contact your trainer for more guidance.') }));
  }
}
async function submitQuiz(host, part) {
  const Q = S.quizzes[part];
  const d = Q.data;
  const missing = d.questions.filter(q => !Q.answers[q.id]).length;
  if (missing) return fb('info', null, L(`Còn ${missing} câu chưa chọn đáp án.`, `${missing} question(s) still unanswered.`));
  try {
    Q.result = Q.practice ? gradeQuiz(Q.raw, Q.answers, lang()) : await api.grade(part, Q.answers, bridge.sessionId, S.learner.memberId, lang());
  } catch (e) { return fb('bad', L('Không nộp được', 'Could not submit'), apiError(e)); }
  Q.attempts++;
  const r = Q.result;
  for (const p of r.perQuestion) recordAnswer(`${part}.${p.id}`, p.given, p.correct);
  bridge.emit('quiz.submitted', { part, correct: r.correct, total: r.total, passed: r.passed, practice: Q.practice });
  if (r.passed) { complete(QUIZ_META[part].doneId); S.scene?.cheer(); S.guide?.react(part === 'final' ? 'graduate' : 'fire', part === 'final' ? L('Xuất sắc! Bạn đạt LA-01.', 'Excellent! You passed LA-01.') : L('Đạt Phần 1! Phần 2 đã mở.', 'Part 1 passed! Part 2 is open.')); }
  else S.guide?.react('worried', L('Chưa đạt. Ôn mục được gợi ý rồi làm lại nhé.', 'Not passed yet. Review the suggested topics and try again.'));
  $('feedback').replaceChildren();
  drawQuiz(host, part);
  host.querySelector(':scope > .fb')?.scrollIntoView({ block: 'center', behavior: S.reduced ? 'auto' : 'smooth' });
}

// ---- Done
function renderDone() {
  showLine({ upstream: 0, wip: 0, done: 50, clock: '10:00', starved: 0, info: L('Đơn 50 pack đã sẵn sàng giao', 'The 50-pack order is ready to ship') });
  S.scene?.cheer();
  const passed = !!S.done.quiz && !!S.done['t-quiz'];
  if (!S.completedSent && passed) { S.completedSent = true; bridge.emit('experience.completed', { minutes: bridge.minutes(), mistakes: S.mistakes }); }
  $('interaction').append(h('div', { class: 'badge-card' }, voltyAvatar('lg', 'graduate'),
    h('p', { class: 'eyebrow', text: 'Lean Academy · Awareness' }),
    h('h3', { style: 'justify-content:center;text-transform:none;color:var(--navy);font-size:20px', text: passed ? L('Hoàn thành LA-01', 'LA-01 completed') : L('Chưa hoàn thành bài đánh giá', 'Assessment not completed yet') }),
    h('p', { text: `${S.learner.name || S.learner.memberId} · ${new Date().toLocaleDateString(locale())}` }),
    h('p', { class: 'meta', text: L(`Thời gian học khoảng ${bridge.minutes()} phút · ${S.mistakes} lần chọn chưa đúng`, `About ${bridge.minutes()} min of learning · ${S.mistakes} incorrect choices`) }),
    h('p', { class: 'meta', text: bridge.embedded ? L('Kết quả bài đánh giá đã được Lean Academy ghi nhận.', 'Your assessment result has been recorded by Lean Academy.') : (S.quizzes.final.practice ? L('Chế độ luyện tập: kết quả không được ghi nhận chứng nhận.', 'Practice mode: the result does not count towards certification.') : L('Kết quả bài đánh giá được ghi trên server.', 'Your assessment result is recorded on the server.')) })),
    h('button', { class: 'btn ghost', type: 'button', onclick: (e) => {
      const b = e.currentTarget;
      if (b.dataset.armed) { bridge.clear(S.learner.memberId); location.reload(); return; }
      b.dataset.armed = '1'; b.textContent = L('Bấm lần nữa để xóa tiến độ và học lại', 'Click again to clear progress and restart');
      setTimeout(() => { delete b.dataset.armed; b.textContent = L('Học lại từ đầu', 'Restart from the beginning'); }, 4000);
    } }, L('Học lại từ đầu', 'Restart from the beginning')));
}

// ---------------------------------------------------------------- classroom
function followCaptain() {
  S.room.stop = pollRoom(api, S.room.code, S.room.token, (room) => {
    const idx = stepIndex(room.step);
    const moved = idx !== S.room.captainStepIdx;
    S.room.captainStepIdx = idx;
    if (moved && idx !== S.idx) go(idx, { fromCaptain: true });
    else renderNav(), renderStepper();
    if (room.simCmd && room.simCmd.at > S.room.lastSimAt) {
      S.room.lastSimAt = room.simCmd.at;
      if (room.simCmd.type === 'playV1' && step().id === 'flow') { stopV1(); S.v1.k = -1; S.v1.refresh?.(); playV1(true); }
    }
  }, () => { $('modeBadge').textContent = `${S.learner.memberId} · ${L('Mất kết nối, đang thử lại…', 'Connection lost, retrying…')}`; });
}

function openCaptain() {
  $('btnCaptain').hidden = false;
  $('btnCaptain').addEventListener('click', toggleCaptain);
  toggleCaptain(true);
  $('roomCode').textContent = S.room.code;
  const url = new URL(location.href); url.search = `?room=${S.room.code}`;
  $('joinUrl').textContent = url.toString();
  $('capSync').addEventListener('click', () => api.setStep(S.room.code, S.room.token, step().id).catch(() => {}));
  $('capSim').addEventListener('click', () => {
    if (step().id !== 'flow') go(stepIndex('flow'));
    api.setStep(S.room.code, S.room.token, 'flow', { type: 'playV1' }).catch(() => {});
    stopV1(); S.v1.k = -1; S.v1.refresh?.(); playV1(true);
  });
  api.setStep(S.room.code, S.room.token, step().id).catch(() => {});
  S.room.stop = pollRoom(api, S.room.code, S.room.token, drawCaptain, null, 2500);
}
function toggleCaptain(force) {
  const el = $('captain');
  const show = typeof force === 'boolean' ? force : el.hidden;
  el.hidden = !show;
  document.querySelector('.layout').classList.toggle('with-captain', show);
  $('btnCaptain').setAttribute('aria-pressed', String(show));
}
function drawCaptain(room) {
  const LS = room.learners || [];
  $('capCount').textContent = `${LS.filter(l => l.online).length}/${LS.length} online`;
  $('capLearners').replaceChildren(...(LS.length ? LS.map(l => h('li', { class: l.online ? '' : 'off' },
    h('span', {}, h('span', { class: 'dot' }), `${l.memberId}${l.name ? ' · ' + l.name : ''}`),
    h('span', { class: 'meta', text: S.steps[stepIndex(l.step)]?.chip || '' }))) : [h('li', { class: 'off', text: L('Chưa có học viên. Chia sẻ mã lớp ở trên.', 'No learners yet. Share the class code above.') })]));
  const stats = room.stats || {};
  const ids = Object.keys(stats).sort();
  $('capStats').replaceChildren(...(ids.length ? ids.map(id => {
    const s = stats[id], n = s.ok + s.wrong;
    return h('div', { class: 'row' }, h('span', {}, h('b', { text: id }), ` · ${L('đúng', 'correct')} ${s.ok}/${n}`),
      h('div', { class: 'bar' }, h('i', { class: 'g', style: `width:${(s.ok / n) * 100}%` }), h('i', { class: 'r', style: `width:${(s.wrong / n) * 100}%` })));
  }) : [h('p', { class: 'meta', text: L('Câu trả lời của học viên sẽ hiện ở đây.', 'Learner answers will appear here.') })]));
}

// ---------------------------------------------------------------- Volty guide
S.toured = new Set();
function vis(el) { return el && el.isConnected && el.offsetParent !== null && !el.disabled ? el : null; }
function q1(sel, root = document) { return [...root.querySelectorAll(sel)].map(vis).find(Boolean) || null; }
/** What should the learner do next? Never reveals the answer, only where to act. */
function nextTarget() {
  const s = step(), I = $('interaction');
  if (canLeave(s.id) && !$('btnNext').disabled && !$('btnNext').hidden) return { el: $('btnNext'), text: L('Xong rồi! Bấm "Tiếp tục" để sang bài sau.', 'Done! Click "Continue" for the next lesson.'), pose: 'point' };
  if (s.kind === 'theory') {
    const n = s.cards.length, seen = S.cardSeen?.[s.id] ?? 0;
    if (seen < n - 1) return { el: q1('.pager .btn:last-child', I), text: L(`Đọc xong thẻ này thì bấm "Thẻ tiếp" (còn ${n - 1 - seen} thẻ).`, `When you finish this card, click "Next card" (${n - 1 - seen} left).`) };
    const c = s.check || {};
    if (c.type === 'classify') { const row = [...I.querySelectorAll('.cls-row')].find(r => !r.querySelector('.cls-btn.ok')); if (row) return { el: row, text: L('Việc này thuộc rổ nào? Bấm VA, NNVA hoặc NVA.', 'Which bin does this task go in? Click VA, NNVA or NVA.'), pose: 'think' }; }
    if (c.type === 'order') return { el: q1('.check-area .opt', I), text: L('Bấm lần lượt 5 nguyên lý, bắt đầu từ cái đầu tiên.', 'Click the 5 principles in order, starting with the first one.'), pose: 'think' };
    if (c.type === 'ack') return { el: q1('.check-area .btn', I), text: L('Sẵn sàng thì bấm nút này để làm bài kiểm tra.', 'When you are ready, click this button to take the test.') };
    return { el: q1('.check-area .prompt', I) || q1('.check-area', I), text: L('Đọc câu hỏi nhanh và chọn một đáp án.', 'Read the quick question and choose an answer.'), pose: 'think' };
  }
  if (s.kind === 'quiz') {
    const fs = [...I.querySelectorAll('fieldset.q')].find(f => !f.querySelector('input:checked'));
    if (fs) return { el: fs, text: L('Chọn đáp án cho câu này.', 'Choose an answer for this question.'), pose: 'think' };
    const sub = q1('button[type=submit]', I); if (sub) return { el: sub, text: L('Đã chọn đủ. Bấm "Nộp bài".', 'All answered. Click "Submit".') };
    const retry = [...I.querySelectorAll('[data-role=retry]')].find(vis);
    if (retry) return { el: retry, text: L('Xem lại giải thích, ôn mục được gợi ý, rồi bấm "Làm lại".', 'Read the explanations, review the suggested topics, then click "Try again".'), pose: 'think' };
  }
  if (s.id === 'flow' && !S.v1.played) return { el: I.querySelector('[data-role=run-v1]'), text: L('Bấm "Chạy vòng 1" và quan sát khu chờ trước đóng gói.', 'Click "Run round 1" and watch the waiting area before packing.') };
  if (s.id === 'pull') return { el: q1('.actions', I), text: L('Xem tín hiệu và cảnh báo, rồi chọn 1 hành động (phím 1–4).', 'Read the signal and any alert, then choose 1 action (keys 1–4).'), pose: 'think' };
  if (s.id === 'stream') { const t = I.querySelector('[data-role=trace]'); if (t && !t.dataset.used) return { el: t, text: L('Bấm để theo dõi một khay đi qua 4 trạm.', 'Click to follow one tray through the 4 stations.') }; }
  if (s.id === 'perfection') { const f = [...I.querySelectorAll('fieldset')].find(f => !f.querySelector('input:checked')); if (f) return { el: f, text: L('Chọn 1 chỉ số ở nhóm này.', 'Choose 1 measure in this group.'), pose: 'think' }; return { el: q1('.btn.primary', I), text: L('Bấm "Kiểm tra lựa chọn".', 'Click "Check my choice".') }; }
  const opt = [...I.querySelectorAll('.opt')].find(o => vis(o) && !o.classList.contains('ok'));
  if (opt) return { el: opt.closest('[role=group]') || opt, text: L('Đọc câu hỏi và chọn một đáp án.', 'Read the question and choose an answer.'), pose: 'think' };
  return { el: I.firstElementChild, text: L('Làm theo hướng dẫn trong khung này.', 'Follow the instructions in this panel.') };
}
function tourFor(s) {
  const I = $('interaction');
  const stage = s.part === 1 ? $('illusFrame') : $('canvasHost');
  const firstOfPart = s.id === 't-intro' || s.id === 'intro';
  const pts = [];
  if (s.part === 1) {
    pts.push({ el: stage, text: L('Xem hình động trước nhé. Bấm ↻ để xem lại.', 'Watch the animation first. Click ↻ to replay it.'), pose: 'present' });
    pts.push({ el: q1('.lgoal', I), text: L('Mục tiêu của mục này: học xong bạn làm được gì.', 'The goal of this topic: what you can do when you finish.'), pose: 'target' });
    pts.push({ el: q1('.tcard', I), text: L('Đọc thẻ: ý chính in đậm, ví dụ đời thường ở ô vàng, từ khóa bấm để xem nghĩa.', 'Read the card: key idea in bold, everyday example in the yellow box, click key terms for their meaning.'), pose: 'read' });
  } else if (s.kind !== 'quiz' && s.id !== 'done') {
    pts.push({ el: stage, text: firstOfPart ? L('Đây là chuyền pack 3D. Kéo để xoay, cuộn để phóng to.', 'This is the 3D pack line. Drag to rotate, scroll to zoom.') : L('Theo dõi chuyền 3D: số liệu thay đổi theo lựa chọn của bạn.', 'Watch the 3D line: the numbers change with your choices.'), pose: 'point' });
    if (firstOfPart) pts.push({ el: q1('.flat'), text: L('Bốn trạm dạng chữ: đọc nhanh số pack đang chờ ở đây.', 'The four stations as text: read the waiting packs here at a glance.'), pose: 'checklist' });
  }
  const t = nextTarget();
  if (t?.el) pts.push({ ...t, ms: 5200 });
  return pts;
}
function scheduleTour(s) {
  if (!S.guide) return;
  if (S.toured.has(s.id)) { S.guide.home(); S.guide.armIdle(); return; }
  S.toured.add(s.id);
  const who = S.learner.name || S.learner.memberId;
  const intro = s.id === 't-intro' ? { text: L(`Chào ${who}! Mình là Captain Volty, mình sẽ dẫn bạn đi từng bước.`, `Hi ${who}! I'm Captain Volty, and I'll guide you step by step.`), pose: 'wave' }
    : s.id === 'intro' ? { text: L('Phần 2 bắt đầu! Mình xuống chuyền thôi.', 'Part 2 starts now! Let\'s head to the line.'), pose: 'megaphone' }
    : s.id === 'done' ? { text: L('Chúc mừng bạn đã hoàn thành LA-01!', 'Congratulations, you have completed LA-01!'), pose: 'graduate', ms: 5000 } : null;
  setTimeout(() => { if (step() === s) S.guide.tour(s.id === 'done' ? [] : tourFor(s), { intro }); }, 600);
}

// ---------------------------------------------------------------- util
const wait = (ms) => new Promise(r => setTimeout(r, ms));

boot().catch((e) => {
  console.error(e);
  document.body.prepend(h('div', { class: 'fb bad', style: 'margin:16px' }, L('Không khởi động được khóa học: ', 'The course could not start: '), e.message));
});
