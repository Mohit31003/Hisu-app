#!/usr/bin/env node
/**
 * Naya article ek command me:
 *   node scripts/new-article.mjs "SIP vs lumpsum" --category invest --path investing-basics
 *
 * - content/articles/<id>/article.json  (template)
 * - content/articles/<id>/quiz.json     (template)
 * - chuna path ke articles array me id jod deta hai
 */
import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);
const title = args.find((a) => !a.startsWith('--'));
const flag = (name) => {
  const i = args.indexOf('--' + name);
  return i >= 0 ? args[i + 1] : null;
};

if (!title) {
  console.log('Usage: node scripts/new-article.mjs "Article title" [--category invest] [--path investing-basics] [--id my-id]');
  process.exit(1);
}

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48);
const id = flag('id') || slug(title);
const category = flag('category') || 'basics';
const pathId = flag('path');

const dir = path.join(ROOT, 'content', 'articles', id);
try {
  await access(dir);
  console.log(`Article "${id}" already exists at content/articles/${id}`);
  process.exit(1);
} catch (e) { /* naya hai */ }

await mkdir(dir, { recursive: true });

const article = {
  id,
  category,
  instrument: title,
  title,
  oneLine: 'TODO: ek line me is article ka saar likho.',
  how: [
    'TODO: pehli baat — kya hai aur kaise kaam karta hai.',
    'TODO: doosri baat — numbers ya rules.',
    'TODO: teesri baat — kiske liye sahi hai.'
  ],
  numbers: { text: 'TODO: ek asli number wala example.', toolId: null },
  suits: ['TODO: kiske liye accha hai'],
  notSuits: ['TODO: kiske liye nahi'],
  watch: ['TODO: ek savdhani'],
  related: []
};

const quiz = [
  { q: 'TODO: sawaal 1?', options: ['Option A', 'Option B', 'Option C'], a: 0, why: 'TODO: jawab kyun sahi hai.' },
  { q: 'TODO: sawaal 2?', options: ['Option A', 'Option B', 'Option C'], a: 0, why: 'TODO: jawab kyun sahi hai.' },
  { q: 'TODO: sawaal 3?', options: ['Option A', 'Option B', 'Option C'], a: 0, why: 'TODO: jawab kyun sahi hai.' }
];

await writeFile(path.join(dir, 'article.json'), JSON.stringify(article, null, 2) + '\n');
await writeFile(path.join(dir, 'quiz.json'), JSON.stringify(quiz, null, 2) + '\n');

let pathNote = 'no path';
if (pathId) {
  const pf = path.join(ROOT, 'content', 'paths.json');
  const paths = JSON.parse(await readFile(pf, 'utf8'));
  const p = (paths.items || []).find((x) => x.id === pathId);
  if (!p) {
    pathNote = `path "${pathId}" not found (skipped)`;
  } else if (p.articles.includes(id)) {
    pathNote = `already in "${pathId}"`;
  } else {
    p.articles.push(id);
    await writeFile(pf, JSON.stringify(paths, null, 2) + '\n');
    pathNote = `added to "${pathId}"`;
  }
}

console.log(`created content/articles/${id}/article.json + quiz.json`);
console.log(`path: ${pathNote}`);
console.log('');
console.log('Next:');
console.log('  1. article.json me TODO lines bharo (aur quiz.json me sawaal)');
console.log('  2. node scripts/build-content.mjs');
console.log('  3. node scripts/verify.mjs');
console.log('  4. commit + push');
