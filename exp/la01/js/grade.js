// Final-check grading. Runs on the server (E1). The browser only uses it in
// practice mode (no server), and results from practice are never sent as E1.
//
// Languages: the Vietnamese text is the source. A quiz file may carry
// `i18n.en` with translated scenario/prompt/options/explain per question id.
// Answers, option ids and pass rules are never translated, so both languages
// are graded by exactly the same key.

export const LANGS = ['vi', 'en'];
export const normLang = (l) => (LANGS.includes(String(l || '').toLowerCase().slice(0, 2)) ? String(l).toLowerCase().slice(0, 2) : 'vi');

/** Returns a copy of the quiz with text in `lang` (falls back to Vietnamese per field). */
export function localizeQuiz(quiz, lang = 'vi') {
  const { i18n, ...base } = quiz;
  const L = normLang(lang);
  const tr = L === 'vi' ? null : i18n?.[L];
  return {
    ...base,
    lang: L,
    scenario: tr?.scenario || base.scenario,
    questions: base.questions.map(q => {
      const t = tr?.questions?.[q.id];
      return {
        ...q,
        principle: t?.principle || q.principle,
        prompt: t?.prompt || q.prompt,
        options: q.options.map(o => ({ ...o, text: t?.options?.[o.id] || o.text })),
        explain: t?.explain || q.explain,
      };
    }),
  };
}

/** Explanations in every available language, so a learner who switches language after grading still reads them. */
function explainByLang(quiz, q) {
  const out = { vi: q.explain };
  for (const [l, tr] of Object.entries(quiz.i18n || {})) out[l] = tr.questions?.[q.id]?.explain || q.explain;
  return out;
}

export function publicQuiz(quiz, lang = 'vi') {
  const q = localizeQuiz(quiz, lang);
  return {
    code: q.code, contentVersion: q.contentVersion, lang: q.lang, passRule: q.passRule, scenario: q.scenario,
    questions: q.questions.map(({ answer, explain, ...rest }) => rest),
  };
}

export function gradeQuiz(quiz, answers = {}, lang = 'vi') {
  const loc = localizeQuiz(quiz, lang);
  const rule = loc.passRule;
  const perQuestion = loc.questions.map((q, i) => {
    const given = answers[q.id] ?? null;
    return { id: q.id, principle: q.principle, lesson: q.lesson, mandatory: !!q.mandatory,
             given, correct: given === q.answer, answer: q.answer, explain: q.explain,
             explainI18n: explainByLang(quiz, quiz.questions[i]) };
  });
  const correct = perQuestion.filter(p => p.correct).length;
  const mandatoryOk = rule.mustCorrect.every(id => perQuestion.find(p => p.id === id)?.correct);
  const passed = correct >= rule.minCorrect && mandatoryOk;
  const reviewLessons = [...new Set(perQuestion.filter(p => !p.correct).map(p => p.lesson))];
  return { code: loc.code, contentVersion: loc.contentVersion, lang: loc.lang, correct, total: perQuestion.length,
           mandatoryOk, passed, perQuestion, reviewLessons };
}
