// Reads the server-side data once (quizzes with answers, manifest, step ids).
// Paths are relative to the project root so they also resolve on Vercel (process.cwd() = /var/task).
import { readFileSync } from 'node:fs';
import path from 'node:path';

export function loadData(root) {
  const read = (f) => JSON.parse(readFileSync(path.join(root, f), 'utf8'));
  return {
    quizzes: { final: read('server/quiz-la01.json'), theory: read('server/quiz-la01-theory.json') },
    manifest: read('exp/la01/manifest.json'),
    steps: [...read('exp/la01/content/la01.theory.vi.json').steps, ...read('exp/la01/content/la01.vi.json').steps].map(s => s.id),
  };
}
