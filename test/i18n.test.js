// VI | EN parity: the English content must have exactly the same structure, ids and
// answer keys as the Vietnamese source, so switching language never changes grading or progress.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gradeQuiz, publicQuiz, localizeQuiz } from '../exp/la01/js/grade.js';

const json = (p) => JSON.parse(readFileSync(new URL('../' + p, import.meta.url), 'utf8'));
const VI_CHARS = /[ạảãàáâậầấẩẫăắằặẳẵẹẻẽèéêềếểễệịỉĩìíọỏõòóôồốổỗộơờớởỡợụủũùúưừứửữựỵỷỹỳýđ]/i;

// Keys whose values are language-neutral (ids, answers, numbers, routing) and must match exactly.
const SAME = new Set(['id', 'kind', 'part', 'quizPart', 'scene', 'visual', 'correct', 'correctOrder', 'blocked', 'requiresSim', 'primaryCorrect',
  'secondaryCorrect', 'key', 'type', 'minutes', 'icon', 'n', 'url', 'code', 'contentVersion', 'en', 'vi']);
// Fields that intentionally keep Vietnamese in the English file (bilingual name pairs).
const KEEP_VI = new Set(['vi']);

function compare(a, b, path, issues) {
  if (Array.isArray(a)) {
    if (!Array.isArray(b) || a.length !== b.length) return issues.push(`${path}: array length ${a.length} vs ${b?.length}`);
    a.forEach((x, i) => compare(x, b[i], `${path}[${i}]`, issues));
    return;
  }
  if (a && typeof a === 'object') {
    const ka = Object.keys(a).sort().join(), kb = Object.keys(b || {}).sort().join();
    if (ka !== kb) return issues.push(`${path}: keys [${ka}] vs [${kb}]`);
    for (const k of Object.keys(a)) {
      const p = `${path}.${k}`;
      if (SAME.has(k) && typeof a[k] !== 'object') { if (a[k] !== b[k]) issues.push(`${p}: ${a[k]} ≠ ${b[k]}`); continue; }
      compare(a[k], b[k], p, issues);
    }
    return;
  }
  if (typeof a === 'string' && typeof b === 'string') {
    const key = path.split('.').pop().replace(/\[\d+\]$/, '');
    if (!KEEP_VI.has(key) && VI_CHARS.test(b)) issues.push(`${path}: Vietnamese left in English: "${b.slice(0, 60)}"`);
    if (!b.trim()) issues.push(`${path}: empty English text`);
  }
}

for (const f of ['la01', 'la01.theory']) {
  test(`${f}: English file mirrors the Vietnamese one (structure, ids, answers) and has no Vietnamese text`, () => {
    const issues = [];
    compare(json(`exp/la01/content/${f}.vi.json`), json(`exp/la01/content/${f}.en.json`), f, issues);
    assert.deepEqual(issues, []);
  });
}

for (const f of ['quiz-la01', 'quiz-la01-theory']) {
  const q = json(`server/${f}.json`);
  test(`${f}: every question and option has English text`, () => {
    const en = q.i18n?.en;
    assert.ok(en?.scenario && !VI_CHARS.test(en.scenario));
    for (const x of q.questions) {
      const t = en.questions[x.id];
      assert.ok(t, x.id);
      for (const k of ['prompt', 'explain', 'principle']) assert.ok(t[k] && !VI_CHARS.test(t[k]), `${x.id}.${k}`);
      assert.deepEqual(Object.keys(t.options).sort(), x.options.map(o => o.id).sort(), x.id);
      for (const o of Object.values(t.options)) assert.ok(o && !VI_CHARS.test(o), `${x.id} option`);
    }
  });
  test(`${f}: grading is identical in both languages; English public quiz has no answers`, () => {
    const key = Object.fromEntries(q.questions.map(x => [x.id, x.answer]));
    const wrong = { ...key, [q.questions[0].id]: 'Z' };
    for (const answers of [key, wrong]) {
      const vi = gradeQuiz(q, answers, 'vi'), en = gradeQuiz(q, answers, 'en');
      assert.equal(vi.correct, en.correct); assert.equal(vi.passed, en.passed); assert.equal(vi.mandatoryOk, en.mandatoryOk);
      assert.equal(en.lang, 'en');
      assert.ok(en.perQuestion.every(p => p.explainI18n.vi && p.explainI18n.en && p.explain === p.explainI18n.en));
    }
    const pub = publicQuiz(q, 'en');
    assert.equal(pub.i18n, undefined);
    for (const x of pub.questions) { assert.equal(x.answer, undefined); assert.equal(x.explain, undefined); assert.ok(!VI_CHARS.test(x.prompt)); }
    assert.equal(localizeQuiz(q, 'fr').lang, 'vi', 'unknown language falls back to Vietnamese');
  });
}

test('static UI dictionary has both languages for every key', async () => {
  const src = readFileSync(new URL('../exp/la01/js/i18n.js', import.meta.url), 'utf8');
  const block = src.slice(src.indexOf('const DICT = {'), src.indexOf('};', src.indexOf('const DICT = {')));
  const rows = [...block.matchAll(/^\s*'?([\w.]+)'?: \[(.*)\],?$/gm)];
  assert.ok(rows.length > 30);
  for (const [, k, pair] of rows) {
    const parts = pair.split(/',\s*'/);
    assert.equal(parts.length, 2, k);
    assert.ok(!VI_CHARS.test(parts[1]), `${k}: English side has Vietnamese`);
  }
  const html = readFileSync(new URL('../exp/la01/index.html', import.meta.url), 'utf8');
  for (const m of html.matchAll(/data-i18n(?:-html)?="([\w.]+)"/g)) assert.ok(block.includes(`${m[1]}'`) || block.includes(`${m[1]}:`), `missing key ${m[1]}`);
  for (const m of html.matchAll(/data-i18n-attr="([^"]+)"/g)) for (const pair of m[1].split(';')) { const key = pair.split(':')[1].trim(); assert.ok(block.includes(`'${key}'`) || block.includes(` ${key}:`), `missing key ${key}`); }
});
