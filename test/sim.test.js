import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate, SCENARIOS, createPullGame, pullDecide, pullView, pullMetrics, correctPath } from '../exp/la01/js/sim.js';

test('V1 fixed batch handover matches the course data', () => {
  const { metrics, rows } = simulate(SCENARIOS.V1);
  assert.equal(metrics.assembled, 60);
  assert.equal(metrics.packed, 40);
  assert.equal(metrics.waitingAtDeadline, 20);
  assert.equal(metrics.starvedIntervals, 2);
  assert.equal(metrics.shortfall, 10);
  assert.deepEqual(rows.map(r => r.packed), [0, 0, 10, 10, 10, 10]);
  assert.deepEqual(rows.map(r => r.wip), [0, 0, 20, 10, 30, 20]);
});

test('V2 reference run: 50/50, nothing waiting, never starved', () => {
  const { metrics, rows } = simulate(SCENARIOS.V2);
  assert.equal(metrics.packed, 50);
  assert.equal(metrics.waitingAtDeadline, 0);
  assert.equal(metrics.starvedIntervals, 0);
  assert.deepEqual(rows.map(r => r.packed), [10, 10, 10, 10, 10, 0]);
});

test('Final assessment scenario: 32/40, 16 waiting, 2 starved', () => {
  const { metrics } = simulate(SCENARIOS.EVAL);
  assert.equal(metrics.assembled, 48);
  assert.equal(metrics.packed, 32);
  assert.equal(metrics.waitingAtDeadline, 16);
  assert.equal(metrics.starvedIntervals, 2);
});

test('Pull game correct path reproduces V2 exactly', () => {
  const { path, state } = correctPath();
  assert.deepEqual(path, ['supply_one', 'supply_one', 'supply_one', 'stop_quarantine', 'supply_one', 'supply_one', 'end_order']);
  const m = pullMetrics(state);
  assert.equal(m.packed, 50); assert.equal(m.waitingAtDeadline, 0); assert.equal(m.starvedIntervals, 0);
  assert.equal(m.mandatoryCleared, true); assert.equal(m.mistakes, 0);
  assert.deepEqual(state.rows.map(r => r.packed), simulate(SCENARIOS.V2).rows.map(r => r.packed));
});

test('Cell drop: continuing supply is always blocked and leaves the line unchanged', () => {
  let s = createPullGame();
  for (let k = 0; k < 3; k++) s = pullDecide(s, 'supply_one').state;
  assert.equal(pullView(s).event, 'cell_drop');
  for (const a of ['supply_one', 'supply_extra']) {
    const r = pullDecide(s, a);
    assert.equal(r.ok, false); assert.equal(r.code, 'unsafe_continue');
    assert.equal(r.state.i, s.i); assert.equal(r.state.done, s.done); assert.equal(r.state.wip, s.wip);
  }
  const r = pullDecide(s, 'stop_quarantine');
  assert.equal(r.ok, true); assert.equal(pullView(r.state).event, null);
});

test('Wrong choices get specific codes', () => {
  const s = createPullGame();
  assert.equal(pullDecide(s, 'supply_extra').code, 'overproduce');
  assert.equal(pullDecide(s, 'end_order').code, 'demand_remains');
  assert.equal(pullDecide(s, 'stop_quarantine').code, 'no_abnormality');
});
