#!/usr/bin/env node
/**
 * Finance digest: content/feeds.json ke RSS feeds padho, keywords se filter karo,
 * naye items digest/latest.md me likho (aur purane chhod do).
 *
 *   node scripts/digest.mjs
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const cfg = JSON.parse(await readFile(path.join(ROOT, 'content', 'feeds.json'), 'utf8'));
const SEEN_FILE = path.join(ROOT, 'digest', 'seen.json');
const OUT_FILE = path.join(ROOT, 'digest', 'latest.md');

const today = new Date().toISOString().slice(0, 10);

async function readJsonSafe(p, fallback) {
  try { return JSON.parse(await readFile(p, 'utf8')); } catch (e) { return fallback; }
}

function stripTags(s) {
  return String(s || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseFeed(xml) {
  const items = [];
  const blocks = xml.match(/<item[\s\S]*?<\/item>/gi) || xml.match(/<entry[\s\S]*?<\/entry>/gi) || [];
  for (const b of blocks) {
    const title = (b.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1];
    const link = (b.match(/<link[^>]*>([\s\S]*?)<\/link>/i) || [])[1]
      || (b.match(/<link[^>]*href="([^"]+)"/i) || [])[1];
    const date = (b.match(/<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i) || [])[1]
      || (b.match(/<updated[^>]*>([\s\S]*?)<\/updated>/i) || [])[1]
      || (b.match(/<dc:date[^>]*>([\s\S]*?)<\/dc:date>/i) || [])[1];
    const desc = (b.match(/<description[^>]*>([\s\S]*?)<\/description>/i) || [])[1] || '';
    const t = stripTags(title);
    if (!t) continue;
    items.push({
      title: t,
      link: stripTags(link),
      date: stripTags(date),
      text: stripTags(desc).slice(0, 300)
    });
  }
  return items;
}

// proxy wale environment me fetch fail hota hai — curl fallback
function curlGet(url) {
  return new Promise((resolve) => {
    execFile('curl', ['-sL', '--max-time', '25', '-A', 'HISU-digest/1.0', url], { maxBuffer: 8 * 1024 * 1024 }, (err, stdout) => {
      if (err || !stdout) resolve(null);
      else resolve(stdout);
    });
  });
}

async function fetchFeed(url) {
  // 1) normal fetch
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 20000);
    const res = await fetch(url, { signal: ctrl.signal, headers: { 'user-agent': 'HISU-digest/1.0' } });
    clearTimeout(timer);
    if (res.ok) {
      const xml = await res.text();
      return { ok: true, items: parseFeed(xml) };
    }
  } catch (e) { /* fallback niche */ }

  // 2) curl fallback (proxy / restricted network)
  const xml = await curlGet(url);
  if (xml) return { ok: true, items: parseFeed(xml) };
  return { ok: false, status: 'fetch failed', items: [] };
}

const keywords = (cfg.keywords || []).map((k) => k.toLowerCase());
const exclude = (cfg.exclude || []).map((k) => k.toLowerCase());
const matches = (it) => {
  const hay = (it.title + ' ' + it.text).toLowerCase();
  if (exclude.some((k) => hay.includes(k))) return false;   // noise hatao
  return keywords.some((k) => hay.includes(k));
};

const seen = await readJsonSafe(SEEN_FILE, {});
const found = [];
const report = [];
const seenTitles = new Set();

// title normalize: source suffix aur punctuation hatao (dedupe ke liye)
function normTitle(t) {
  return String(t || '')
    .replace(/\s+-\s+[^-]{2,40}$/, '')       // " - The Hindu" hatao
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// strong keywords ko zyada weight
const strong = ['repo rate', 'interest rate', 'ppf', 'small savings', 'income tax', 'tds', 'gst',
  'mutual fund', 'sebi', 'credit card', 'upi', 'home loan', 'insurance', 'nps', 'epf', 'deadline'];
function score(it) {
  const hay = (it.title + ' ' + it.text).toLowerCase();
  let s = 0;
  strong.forEach((k) => { if (hay.includes(k)) s += 2; });
  if (/\b(2026|2027)\b/.test(it.title)) s += 1;
  return s;
}

function timeOf(it) {
  const d = new Date(it.date);
  return isNaN(d) ? 0 : d.getTime();
}

for (const f of cfg.feeds || []) {
  const r = await fetchFeed(f.url);
  report.push(`${f.name}: ${r.ok ? r.items.length + ' items' : 'fail (' + r.status + ')'}`);
  if (!r.ok) continue;
  let taken = 0;
  for (const it of r.items) {
    if (taken >= 6) break;                    // per feed max
    if (!matches(it)) continue;
    const nt = normTitle(it.title);
    if (seenTitles.has(nt)) continue;         // duplicate title
    const key = (it.link || it.title).slice(0, 180);
    if (seen[key]) continue;                  // pehle bhej diya
    seenTitles.add(nt);
    found.push({ ...it, source: f.name, key, score: score(it), t: timeOf(it) });
    taken += 1;
  }
}

found.sort((a, b) => (b.score - a.score) || (b.t - a.t));
found.splice(15);                              // total max 15

const now = new Date().toISOString();
found.forEach((it) => { seen[it.key] = now; });

// seen ko chhota rakho (60 din)
const cutoff = Date.now() - 60 * 86400000;
Object.keys(seen).forEach((k) => { if (new Date(seen[k]).getTime() < cutoff) delete seen[k]; });

await mkdir(path.dirname(OUT_FILE), { recursive: true });
await writeFile(SEEN_FILE, JSON.stringify(seen, null, 2) + '\n');

const lines = [];
lines.push('# Finance digest — ' + today);
lines.push('');
lines.push('_Generated ' + now.slice(0, 16).replace('T', ' ') + ' UTC_');
lines.push('');
if (!found.length) {
  lines.push('Aaj koi naya keyword-matching update nahi mila.');
} else {
  lines.push('**' + found.length + ' naya update**');
  lines.push('');
  found.forEach((it) => {
    lines.push('### ' + it.title);
    if (it.date) lines.push('_' + it.date + ' · ' + it.source + '_');
    else lines.push('_' + it.source + '_');
    if (it.text) lines.push('', it.text);
    if (it.link) lines.push('', it.link);
    lines.push('');
  });
}
lines.push('---');
lines.push('Feeds: ' + report.join(' · '));

await writeFile(OUT_FILE, lines.join('\n') + '\n');
console.log('digest: ' + found.length + ' new items');
console.log(report.join('\n'));
