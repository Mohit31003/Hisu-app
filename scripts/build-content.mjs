#!/usr/bin/env node
/**
 * content/  ->  src/data/*.json (remote copy)
 *            ->  src/js/data/bundled-content.js (offline fallback)
 *            ->  dist/app (Capacitor webDir) + dist/data (GitHub Pages)
 *
 *   node scripts/build-content.mjs
 */
import { readFile, writeFile, mkdir, rm, readdir, cp } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const CONTENT = path.join(ROOT, 'content');
const SRC = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');

const readJson = async (p) => JSON.parse(await readFile(p, 'utf8'));
const writeJson = async (p, obj) => {
  await mkdir(path.dirname(p), { recursive: true });
  await writeFile(p, JSON.stringify(obj, null, 2) + '\n');
};

const today = new Date().toISOString().slice(0, 10);

// ---------- read content/ ----------
const categories = await readJson(path.join(CONTENT, 'categories.json'));
const glossary = await readJson(path.join(CONTENT, 'glossary.json'));
const paths = await readJson(path.join(CONTENT, 'paths.json'));
const notices = await readJson(path.join(CONTENT, 'notices.json'));
let keyDates = { items: [] };
try { keyDates = await readJson(path.join(CONTENT, 'keydates.json')); } catch (e) { /* optional */ }
const RATE_SETS = [];
const rateSets = {};
for (const id of RATE_SETS) {
  try { rateSets[id] = await readJson(path.join(CONTENT, id + '.json')); }
  catch (e) { problems.push(id + '.json: missing'); }
}

let picks = { items: [] };
try { picks = await readJson(path.join(CONTENT, 'blog', 'posts.json')); } catch (e) { /* optional */ }

let news = { items: [] };
try { news = await readJson(path.join(CONTENT, 'news.json')); } catch (e) { /* optional */ }

let bankRates = null;
try { bankRates = await readJson(path.join(CONTENT, 'bankrates.json')); } catch (e) { problems.push('bankrates.json: missing'); }

const dirs = (await readdir(path.join(CONTENT, 'lessons'), { withFileTypes: true }))
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();

const todayISO = new Date().toISOString().slice(0, 10);
const isVisible = (a) => {
  if (a.status === 'draft') return false;
  if (a.publishOn && a.publishOn > todayISO) return false;
  return true;
};

const articles = [];
const quizzes = {};
const problems = [];

for (const id of dirs) {
  const dir = path.join(CONTENT, 'lessons', id);
  let article;
  try {
    article = await readJson(path.join(dir, 'article.json'));
  } catch (e) {
    problems.push(id + ': article.json missing or invalid');
    continue;
  }
  if (!article.id) article.id = id;
  if (article.id !== id) problems.push(`${id}: id "${article.id}" does not match folder`);
  ['title', 'oneLine', 'category'].forEach((k) => {
    if (!article[k]) problems.push(`${id}: missing "${k}"`);
  });
  if (!Array.isArray(article.how) || !article.how.length) problems.push(`${id}: missing "how" lines`);
  articles.push(article);

  try {
    const quiz = await readJson(path.join(dir, 'quiz.json'));
    if (Array.isArray(quiz) && quiz.length) {
      quiz.forEach((q, i) => {
        if (!q.q || !Array.isArray(q.options) || q.options.length < 2) problems.push(`${id}: quiz ${i + 1} malformed`);
        if (typeof q.a !== 'number' || q.a < 0 || q.a >= (q.options || []).length) problems.push(`${id}: quiz ${i + 1} answer index invalid`);
      });
      quizzes[id] = quiz;
    }
  } catch (e) {
    if (e.code !== 'ENOENT') problems.push(id + ': quiz.json invalid');
  }
}

// ---------- paths: missing article ids hata do (build fail na ho) ----------
const ids = new Set(articles.map((a) => a.id));
const warnings = [];
for (const pth of paths.items || []) {
  const before = (pth.articles || []).length;
  pth.articles = (pth.articles || []).filter((id) => ids.has(id));
  if (pth.articles.length !== before) {
    warnings.push(`path "${pth.id}": ${before - pth.articles.length} missing article(s) hata diye`);
  }
}

// ---------- write src/data (remote copy for local + hosting) ----------
await writeJson(path.join(SRC, 'data', 'articles.json'), {
  version: categories.version || 1,
  updatedOn: categories.updatedOn || today,
  categories: categories.items,
  items: articles.filter(isVisible)
});
await writeJson(path.join(SRC, 'data', 'quizzes.json'), { version: 1, updatedOn: today, items: quizzes });
await writeJson(path.join(SRC, 'data', 'glossary.json'), { version: glossary.version || 1, updatedOn: glossary.updatedOn || today, items: glossary.items });
await writeJson(path.join(SRC, 'data', 'paths.json'), { version: paths.version || 1, updatedOn: paths.updatedOn || today, items: paths.items });
const liveNotices = (notices.items || []).filter((n) => !n.expiresOn || n.expiresOn >= today);
await writeJson(path.join(SRC, 'data', 'keydates.json'), keyDates);
await writeJson(path.join(SRC, 'data', 'notices.json'), { version: notices.version || 1, updatedOn: notices.updatedOn || today, items: liveNotices });

if (bankRates) await writeJson(path.join(SRC, 'data', 'bankrates.json'), bankRates);
await writeJson(path.join(SRC, 'data', 'news.json'), news);
// sirf live articles app me jate hain
const livePicks = { version: picks.version || 1, updatedOn: picks.updatedOn || '', items: (picks.items || []).filter((x) => x && x.status !== 'draft' && x.status !== 'scheduled') };
await writeJson(path.join(SRC, 'data', 'picks.json'), livePicks);
for (const id of RATE_SETS) {
  if (rateSets[id]) await writeJson(path.join(SRC, 'data', id + '.json'), rateSets[id]);
}

// govt rates (app ke core/rates.js ke liye src/rates.json bhi banti hai)
let govtRates = { savings: {} };
try {
  govtRates = await readJson(path.join(CONTENT, 'govtrates.json'));
  await writeJson(path.join(SRC, 'rates.json'), govtRates);
  await writeJson(path.join(SRC, 'data', 'govtrates.json'), govtRates);
} catch (e) { problems.push('govtrates.json: missing in content/'); }

// ---------- bundled fallback (single JS file) ----------
const bundled = `/* js/data/bundled-content.js — GENERATED by scripts/build-content.mjs. Do not edit. */
window.FHLearnContent = ${JSON.stringify({ updatedOn: categories.updatedOn || today, categories: categories.items, articles: articles.filter(isVisible) }, null, 2)};
window.FHQuizData = ${JSON.stringify(quizzes, null, 2)};
window.FHGlossary = ${JSON.stringify(glossary.items, null, 2)};
window.FHLearnPaths = ${JSON.stringify(paths.items, null, 2)};
window.FHNotices = ${JSON.stringify(liveNotices, null, 2)};
window.FHBankRates = ${JSON.stringify(bankRates || { banks: [] }, null, 2)};
window.FHRateSets = ${JSON.stringify(rateSets, null, 2)};
window.FHGovRates = ${JSON.stringify(govtRates, null, 2)};
window.FHKeyDates = ${JSON.stringify(keyDates.items || [], null, 2)};
window.FHNews = ${JSON.stringify(news, null, 2)};
window.FHPicks = ${JSON.stringify(livePicks, null, 2)};
`;
await writeFile(path.join(SRC, 'js', 'data', 'bundled-content.js'), bundled);

// ---------- dist ----------
await rm(path.join(DIST, 'app'), { recursive: true, force: true });
await rm(path.join(DIST, 'data'), { recursive: true, force: true });
await cp(SRC, path.join(DIST, 'app'), { recursive: true });
await cp(path.join(SRC, 'data'), path.join(DIST, 'data'), { recursive: true });

console.log(`content -> ${articles.length} articles, ${Object.keys(quizzes).length} quizzes, ${glossary.items.length} terms, ${paths.items.length} paths, ${notices.items.length} notices`);
console.log('built: src/data/*.json, src/js/data/bundled-content.js, dist/app, dist/data');
if (warnings.length) {
  console.log('\nWARNINGS (' + warnings.length + '):');
  warnings.forEach((w) => console.log('  - ' + w));
}

if (problems.length) {
  console.log('\nPROBLEMS (' + problems.length + '):');
  problems.slice(0, 20).forEach((p) => console.log('  - ' + p));
  process.exitCode = 1;
} else {
  console.log('no problems found');
}
