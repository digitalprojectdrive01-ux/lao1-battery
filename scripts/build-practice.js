// Builds the practice-mode quiz files for offline / static-only use (never E1).
// Do NOT deploy these inside Lean Academy: they contain the answers.
import { readFileSync, writeFileSync } from 'node:fs';
for (const [src, out] of [['quiz-la01.json', 'quiz.practice.json'], ['quiz-la01-theory.json', 'quiz-theory.practice.json']]) {
  const q = JSON.parse(readFileSync(new URL('../server/' + src, import.meta.url), 'utf8'));
  writeFileSync(new URL('../exp/la01/content/' + out, import.meta.url), JSON.stringify({ ...q, practice: true }, null, 2));
  console.log('wrote exp/la01/content/' + out);
}
