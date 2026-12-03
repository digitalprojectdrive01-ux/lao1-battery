import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gradeQuiz, publicQuiz } from '../exp/la01/js/grade.js';

const load = (f) => JSON.parse(readFileSync(new URL('../server/' + f, import.meta.url), 'utf8'));
const theory = load('quiz-la01-theory.json');
const final = load('quiz-la01.json');
const key = (q) => Object.fromEntries(q.questions.map(x => [x.id, x.answer]));

test('public quizzes never carry answers', () => {
  for (const q of [theory, final]) for (const x of publicQuiz(q).questions) { assert.equal(x.answer, undefined); assert.equal(x.explain, undefined); }
});
test('theory: 10/10 passes, 8/10 passes (80%), 7/10 fails', () => {
  assert.equal(gradeQuiz(theory, key(theory)).passed, true);
  const a8 = { ...key(theory), tq1: 'X', tq3: 'X' };
  const r8 = gradeQuiz(theory, a8); assert.equal(r8.correct, 8); assert.equal(r8.passed, true);
  const a7 = { ...a8, tq4: 'X' }; assert.equal(gradeQuiz(theory, a7).passed, false);
});
test('theory: a wrong safety question fails even at 9/10', () => {
  for (const id of ['tq2', 'tq10']) { const r = gradeQuiz(theory, { ...key(theory), [id]: 'A' }); assert.equal(r.correct, 9); assert.equal(r.passed, false); assert.equal(r.mandatoryOk, false); }
});
test('final: 5/6 with q3+q4 passes, 5/6 missing q3 fails', () => {
  assert.equal(gradeQuiz(final, { ...key(final), q6: 'A' }).passed, true);
  assert.equal(gradeQuiz(final, { ...key(final), q3: 'A' }).passed, false);
});
test('every theory question points to a theory lesson that exists', () => {
  const steps = JSON.parse(readFileSync(new URL('../exp/la01/content/la01.theory.vi.json', import.meta.url), 'utf8')).steps.map(s => s.id);
  for (const q of theory.questions) assert.ok(steps.includes(q.lesson), q.id);
});
