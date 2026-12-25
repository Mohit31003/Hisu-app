#!/usr/bin/env node
/**
 * Pre-deploy checks for HISU.
 *   node scripts/verify.mjs
 *
 * 1. Every JS file parses (node --check)
 * 2. Every file referenced in index.html exists
 * 3. sw.js caches exactly the files present (no missing, no stale)
 * 4. No dead references to removed modules
 */
import { readFile, readdir, stat } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import path from 'node:path';

const run = promisify(execFile);
const ROOT = path.resolve(import.meta.dirname, '..', 'src');
const errors = [];
const warnings = [];

async function walk(dir, out = []) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.name === '.git' || entry.name === 'node_modules' || entry.name === '.github') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(full, out);
    else out.push(full);
  }
  return out;
}

// ---------- 1. syntax ----------
const allFiles = await walk(ROOT);
const jsFiles = allFiles.filter((f) => f.endsWith('.js') || f.endsWith('.mjs'));
for (const f of jsFiles) {
  try {
    await run(process.execPath, ['--check', f]);
  } catch (e) {
    errors.push(`syntax: ${path.relative(ROOT, f)} — ${String(e.stderr || e.message).split('\n')[0]}`);
  }
}

// ---------- 2. index.html references ----------
const indexHtml = await readFile(path.join(ROOT, 'index.html'), 'utf8');
const refs = [...indexHtml.matchAll(/(?:src|href)="(\.\/[^"]+)"/g)].map((m) => m[1]);
for (const ref of new Set(refs)) {
  try {
    await stat(path.join(ROOT, ref.replace('./', '')));
  } catch {
    errors.push(`index.html points to a missing file: ${ref}`);
  }
}

// ---------- 3. service worker cache list ----------
const sw = await readFile(path.join(ROOT, 'sw.js'), 'utf8');
const cacheBlock = sw.match(/const ASSETS = \[([\s\S]*?)\n\];/);
if (!cacheBlock) {
  errors.push('sw.js: ASSETS list not found');
} else {
  const cached = [...cacheBlock[1].matchAll(/'\.\/([^']*)'/g)].map((m) => m[1]).filter(Boolean);
  const actual = allFiles
    .map((f) => path.relative(ROOT, f).split(path.sep).join('/'))
    .filter((f) => f !== 'sw.js' && f !== 'README.md' && !f.startsWith('scripts/') && !f.startsWith('.github/'));

  const missing = actual.filter((f) => !cached.includes(f));
  const stale = cached.filter((f) => !actual.includes(f));

  missing.forEach((f) => errors.push(`sw.js cache missing: ${f}`));
  stale.forEach((f) => errors.push(`sw.js cache has a file that does not exist: ${f}`));
}

// ---------- 4. dead references ----------
const deadGlobals = ['FHUIMore', 'FHLearnGuides'];
for (const f of jsFiles) {
  const src = await readFile(f, 'utf8');
  for (const g of deadGlobals) {
    if (new RegExp(`window\\.${g}\\b`).test(src) && !path.basename(f).startsWith('app')) {
      warnings.push(`${path.relative(ROOT, f)} still defines ${g} (removed module)`);
    }
  }
}

// ---------- report ----------
const cacheVersion = (sw.match(/hisu-cache-v(\d+)/) || [])[1] || '?';
console.log(`files: ${allFiles.length} | js: ${jsFiles.length} | cache: v${cacheVersion}`);
warnings.forEach((w) => console.log('WARN  ' + w));

if (errors.length) {
  errors.forEach((e) => console.log('FAIL  ' + e));
  console.log(`\n${errors.length} problem(s) found.`);
  process.exit(1);
}
console.log('All checks passed.');
