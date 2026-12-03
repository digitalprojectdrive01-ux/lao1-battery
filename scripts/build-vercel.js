// Build step for Vercel: copy only the public parts into ./public (the site root).
// server/ (answer keys), test/ and the *.practice.json files are never published.
import { cpSync, rmSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'public');
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const keep = (src) => !src.endsWith('.practice.json');
cpSync(path.join(ROOT, 'exp'), path.join(OUT, 'exp'), { recursive: true, filter: keep });
cpSync(path.join(ROOT, 'shell'), path.join(OUT, 'shell'), { recursive: true });
writeFileSync(path.join(OUT, 'robots.txt'), 'User-agent: *\nDisallow: /\n');   // internal training site
console.log('public/ ready: exp/la01, shell (no answer keys)');
