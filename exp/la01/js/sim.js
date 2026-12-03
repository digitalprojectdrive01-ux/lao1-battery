// LA-01 · Battery edition — simulation engine (pure logic, no DOM).
// Shared by the browser experience, the dev server and the unit tests.
//
// Model per 10-minute interval:  complete + pass EOL  ->  hand over  ->  pack.
//   wip_end   = wip_start + handed - packed
//   packed    = min(packCap, wip_start + handed, remainingDemand)
//   "starved" = demand remains but packing did less than capacity for lack of input.

export const INTERVALS = ['09:00–09:10', '09:10–09:20', '09:20–09:30', '09:30–09:40', '09:40–09:50', '09:50–10:00'];

export const SCENARIOS = {
  // Bài 3 · Flow — V1, fixed batch handover (3 trays = 30 packs at the start of interval 3 and 5)
  V1: { id: 'V1', demand: 50, trayPacks: 10, assyCap: 15, packCap: 10,
        assembled: [15, 15, 15, 15, 0, 0], handover: [0, 0, 30, 0, 30, 0], labels: INTERVALS },
  // Bài 4 · Pull — V2, one tray per signal (reference run; the game reproduces it)
  V2: { id: 'V2', demand: 50, trayPacks: 10, assyCap: 15, packCap: 10,
        assembled: [10, 10, 10, 10, 10, 0], handover: [10, 10, 10, 10, 10, 0], labels: INTERVALS },
  // Đánh giá cuối khóa — Chuyền B, mã Y, 13:00–14:00
  EVAL: { id: 'EVAL', demand: 40, trayPacks: 8, assyCap: 12, packCap: 8,
          assembled: [12, 12, 12, 12, 0, 0], handover: [0, 0, 24, 0, 24, 0],
          labels: ['13:00–13:10', '13:10–13:20', '13:20–13:30', '13:30–13:40', '13:40–13:50', '13:50–14:00'] },
};

/** Run one interval. Pure. */
export function stepInterval({ wip, done, demand, packCap }, handed) {
  const remaining = Math.max(0, demand - done);
  const available = wip + handed;
  const packed = Math.min(packCap, available, remaining);
  const starved = remaining > 0 && packed < Math.min(packCap, remaining);
  return { packed, starved, wip: available - packed, done: done + packed };
}

/** Run a whole scenario. Returns rows + metrics. */
export function simulate(cfg) {
  const { demand, packCap, assembled, handover, labels } = cfg;
  let wip = 0, done = 0, finished = 0, handedTotal = 0;
  const rows = [];
  for (let i = 0; i < assembled.length; i++) {
    finished += assembled[i];
    handedTotal += handover[i];
    if (handedTotal > finished) throw new Error(`Interval ${i}: handed over more than finished`);
    const r = stepInterval({ wip, done, demand, packCap }, handover[i]);
    wip = r.wip; done = r.done;
    rows.push({ i, label: labels?.[i] ?? String(i), assembled: assembled[i], handed: handover[i],
                packed: r.packed, wip, done, starved: r.starved, waitingUpstream: finished - handedTotal });
  }
  return {
    rows,
    metrics: {
      demand,
      assembled: finished,
      handed: handedTotal,
      packed: done,
      waitingAtDeadline: wip,
      starvedIntervals: rows.filter(r => r.starved).length,
      shortfall: Math.max(0, demand - done),
    },
  };
}

// ---------------------------------------------------------------------------
// Bài 4 · Pull — decision game.
// Actions: supply_one | supply_extra | stop_quarantine | end_order
// Interval 3 (09:30) carries a "cell dropped" event that must be handled first.
// ---------------------------------------------------------------------------

export const ACTIONS = ['supply_one', 'supply_extra', 'stop_quarantine', 'end_order'];
export const MANDATORY_POINTS = ['p0900', 'p0930', 'p0950'];

export function createPullGame(cfg = SCENARIOS.V2, eventAt = 3) {
  return { cfg, eventAt, i: 0, wip: 0, done: 0, finished: 0, rows: [], eventResolved: false,
           attempts: {}, mistakes: 0, log: [], over: false };
}

/** What the learner sees at the current interval. */
export function pullView(s) {
  const remaining = Math.max(0, s.cfg.demand - s.done);
  const signal = remaining > 0 ? Math.min(s.cfg.trayPacks, remaining) : 0;
  const event = s.i === s.eventAt && !s.eventResolved ? 'cell_drop' : null;
  const pointId = s.i === 0 ? 'p0900' : (s.i === s.eventAt ? 'p0930' : (remaining === 0 ? 'p0950' : null));
  return { i: s.i, label: s.cfg.labels[s.i], remaining, signal, event, pointId, over: s.over,
           wip: s.wip, done: s.done };
}

function expectedAction(v) {
  if (v.event) return 'stop_quarantine';
  if (v.signal > 0) return 'supply_one';
  return 'end_order';
}

/** Apply a decision. Returns { state, ok, code } — wrong choices never change the line state. */
export function pullDecide(s, action) {
  if (s.over) return { state: s, ok: false, code: 'over' };
  if (!ACTIONS.includes(action)) throw new Error('unknown action ' + action);
  const v = pullView(s);
  const want = expectedAction(v);
  const key = v.pointId || `i${s.i}`;
  const attempts = { ...s.attempts, [key]: (s.attempts[key] || 0) + 1 };

  if (action !== want) {
    let code = 'wrong';
    if (v.event && (action === 'supply_one' || action === 'supply_extra')) code = 'unsafe_continue';
    else if (v.event && action === 'end_order') code = 'event_end';
    else if (action === 'supply_extra') code = 'overproduce';
    else if (action === 'stop_quarantine') code = 'no_abnormality';
    else if (action === 'end_order') code = 'demand_remains';
    else if (action === 'supply_one' && v.signal === 0) code = 'no_signal';
    const state = { ...s, attempts, mistakes: s.mistakes + 1,
                    log: [...s.log, { i: s.i, action, ok: false, code }] };
    return { state, ok: false, code };
  }

  if (action === 'stop_quarantine') {
    // Cell isolated, replaced with a same-bin cell confirmed per SOP; same interval continues.
    const state = { ...s, attempts, eventResolved: true, log: [...s.log, { i: s.i, action, ok: true, code: 'quarantined' }] };
    return { state, ok: true, code: 'quarantined' };
  }

  if (action === 'end_order') {
    // Close the order: the remaining intervals run with no supply.
    let st = { ...s, attempts, log: [...s.log, { i: s.i, action, ok: true, code: 'ended' }] };
    st = runRest(st);
    return { state: st, ok: true, code: 'ended' };
  }

  // supply_one
  const handed = v.signal;
  const r = stepInterval({ wip: s.wip, done: s.done, demand: s.cfg.demand, packCap: s.cfg.packCap }, handed);
  const row = { i: s.i, label: v.label, assembled: handed, handed, packed: r.packed, wip: r.wip, done: r.done, starved: r.starved };
  const state = { ...s, attempts, i: s.i + 1, wip: r.wip, done: r.done, finished: s.finished + handed,
                  rows: [...s.rows, row], log: [...s.log, { i: s.i, action, ok: true, code: 'supplied' }] };
  if (state.i >= s.cfg.labels.length) state.over = true;
  return { state, ok: true, code: 'supplied' };
}

function runRest(s) {
  let st = { ...s };
  while (st.i < st.cfg.labels.length) {
    const r = stepInterval({ wip: st.wip, done: st.done, demand: st.cfg.demand, packCap: st.cfg.packCap }, 0);
    st.rows = [...st.rows, { i: st.i, label: st.cfg.labels[st.i], assembled: 0, handed: 0, packed: r.packed, wip: r.wip, done: r.done, starved: r.starved }];
    st.wip = r.wip; st.done = r.done; st.i += 1;
  }
  st.over = true;
  return st;
}

export function pullMetrics(s) {
  return {
    demand: s.cfg.demand, assembled: s.finished, handed: s.finished, packed: s.done,
    waitingAtDeadline: s.wip, starvedIntervals: s.rows.filter(r => r.starved).length,
    shortfall: Math.max(0, s.cfg.demand - s.done), mistakes: s.mistakes,
    mandatoryCleared: MANDATORY_POINTS.every(p => s.log.some(l => l.ok && (
      (p === 'p0900' && l.i === 0) || (p === 'p0930' && l.code === 'quarantined') || (p === 'p0950' && l.code === 'ended')))),
  };
}

/** The correct path through the game (used by tests and the captain's "demo" button). */
export function correctPath(cfg = SCENARIOS.V2, eventAt = 3) {
  let s = createPullGame(cfg, eventAt); const path = [];
  let guard = 0;
  while (!s.over && guard++ < 50) {
    const a = expectedAction(pullView(s)); path.push(a);
    s = pullDecide(s, a).state;
  }
  return { path, state: s };
}
