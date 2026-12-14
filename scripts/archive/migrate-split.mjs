#!/usr/bin/env node
/**
 * One-time migration: src/js/data/*.js  ->  content/ (one file per article)
 *   node scripts/migrate-split.mjs
 */
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC = path.join(ROOT, 'src', 'js', 'data');

async function loadAll() {
  const w = {};
  for (const f of ['content.js', 'articles-extra.js', 'quiz.js', 'quiz-extra.js', 'glossary.js', 'paths.js', 'notices.js']) {
    const code = await readFile(path.join(SRC, f), 'utf8');
    new Function('window', code)(w);
  }
  return w;
}

const w = await loadAll();
const content = path.join(ROOT, 'content');
await rm(content, { recursive: true, force: true });
await mkdir(path.join(content, 'articles'), { recursive: true });

const today = new Date().toISOString().slice(0, 10);

// ---- one folder per article ----
let n = 0;
for (const a of w.FHLearnContent.articles) {
  const dir = path.join(content, 'articles', a.id);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, 'article.json'), JSON.stringify(a, null, 2) + '\n');
  const quiz = (w.FHQuizData || {})[a.id];
  if (Array.isArray(quiz) && quiz.length) {
    await writeFile(path.join(dir, 'quiz.json'), JSON.stringify(quiz, null, 2) + '\n');
  }
  n += 1;
}

// ---- shared files ----
await writeFile(path.join(content, 'categories.json'), JSON.stringify({
  version: 1,
  updatedOn: w.FHLearnContent.updatedOn || today,
  items: w.FHLearnContent.categories
}, null, 2) + '\n');

await writeFile(path.join(content, 'glossary.json'), JSON.stringify({
  version: 1, updatedOn: today, items: w.FHGlossary
}, null, 2) + '\n');

await writeFile(path.join(content, 'paths.json'), JSON.stringify({
  version: 1, updatedOn: today, items: w.FHLearnPaths
}, null, 2) + '\n');

await writeFile(path.join(content, 'notices.json'), JSON.stringify({
  version: 1, updatedOn: today, items: w.FHNotices || []
}, null, 2) + '\n');

// rates + affiliate: pehle se JSON hain
for (const f of ['rates.json', 'affiliate.json']) {
  try {
    const j = JSON.parse(await readFile(path.join(ROOT, 'src', f), 'utf8'));
    await writeFile(path.join(content, f), JSON.stringify(j, null, 2) + '\n');
  } catch (e) { /* skip */ }
}

console.log('split into content/:', n, 'articles |', Object.keys(w.FHQuizData || {}).length, 'quizzes');
