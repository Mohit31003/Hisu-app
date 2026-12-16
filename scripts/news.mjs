#!/usr/bin/env node
/**
 * News feed: content/feeds.json se news items laao, strict filter lagao,
 * content/news.json me max 20 rakho (purane auto-delete).
 *
 *   node scripts/news.mjs
 */
import { readFile, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const cfg = JSON.parse(await readFile(path.join(ROOT, 'content', 'feeds.json'), 'utf8'));
const NEWS_FILE = path.join(ROOT, 'content', 'news.json');
const MAX_ITEMS = 20;
const today = new Date().toISOString().slice(0, 10);

// ---------- strict filter ----------
const MUST_HAVE = [
  'repo rate', 'interest rate', 'fd rate', 'fixed deposit', 'ppf', 'nps', 'epf', 'gst',
  'income tax', 'tds', 'itr', 'sebi', 'mutual fund', 'sip', 'credit card', 'upi',
  'home loan', 'personal loan', 'insurance', 'irdai', 'small savings', 'rbi',
  'savings scheme', 'pension', 'loan rate', 'bank rate', 'tax slab', 'deduction'
];
const NOISE = [
  'auction', 'money market operations', 'statement of position', 'defaulter',
  'recovery certificate', 'remittance order', 'prosecution', 'adjudication',
  'recruitment', 'tender', 'result of the', 'appointment', 'obituary',
  'bollywood', 'cricket', 'box office', 'horoscope', 'lottery', 'gold rate today'
];
const NON_FINANCE = ['movie', 'film', 'song', 'match', 'tournament', 'election rally'];

// HTML tags + entities hatao (Google News description me <a> aata hai)
function plain(s) {
  return String(s || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/<[^>]*$/, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ').trim();
}

function strip(s) {
  return String(s || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ').trim();
}

function parseFeed(xml) {
  const blocks = xml.match(/<item[\s\S]*?<\/item>/gi) || [];
  const out = [];
  for (const b of blocks) {
    const title = strip((b.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1]);
    if (!title) continue;
    const link = strip((b.match(/<link[^>]*>([\s\S]*?)<\/link>/i) || [])[1]);
    const pub = strip((b.match(/<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i) || [])[1]);
    const desc = strip((b.match(/<description[^>]*>([\s\S]*?)<\/description>/i) || [])[1]);
    out.push({ title, link, pub, desc });
  }
  return out;
}

function curlGet(url) {
  return new Promise((resolve) => {
    execFile('curl', ['-sL', '--max-time', '25', '-A', 'HISU-news/1.0', url], { maxBuffer: 8 * 1024 * 1024 }, (err, stdout) => {
      resolve(err || !stdout ? null : stdout);
    });
  });
}

async function get(url) {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 18000);
    const res = await fetch(url, { signal: ctrl.signal, headers: { 'user-agent': 'HISU-news/1.0' } });
    clearTimeout(t);
    if (res.ok) return await res.text();
  } catch (e) { /* curl fallback */ }
  return curlGet(url);
}

// title ka source suffix hatao: " - The Hindu"
function cleanTitle(t) {
  return String(t).replace(/\s+-\s+[^-]{2,40}$/, '').trim();
}
const STOP = new Set(['the','a','an','of','for','and','to','in','on','with','by','from','as','at','is','are','be','will','after','before','over','amid','into','its','it','this','that','new','says','said','may','can','how','why','what','when','who','india','indian']);

function stem(w) {
  return String(w).replace(/(ies)$/, 'y').replace(/(ses|shes|ches|xes)$/, 's')
    .replace(/(ing|ed|es|s)$/, '');
}

function tokens(s) {
  return new Set(String(s || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w))
    .map(stem));
}

// do titles kitne milte-julte hain (0 = alag, 1 = same)
function similarity(a, b) {
  const A = tokens(a);
  const B = tokens(b);
  if (!A.size || !B.size) return 0;
  let inter = 0;
  A.forEach((w) => { if (B.has(w)) inter += 1; });
  return inter / Math.min(A.size, B.size);
}

function norm(t) {
  return cleanTitle(t).toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
}
function sourceOf(raw) {
  const m = String(raw).match(/\s+-\s+([^-]{2,40})$/);
  return m ? m[1].trim() : '';
}
function ts(pub) {
  const d = new Date(pub);
  return isNaN(d) ? 0 : d.getTime();
}

const mustRe = MUST_HAVE;
const TITLE_MUST = [
  'sebi', 'rbi', 'repo rate', 'interest rate', 'fd rate', 'fixed deposit', 'ppf', 'nps', 'epf',
  'gst', 'income tax', 'tds', 'itr', 'mutual fund', 'sip', 'credit card', 'upi', 'home loan',
  'personal loan', 'insurance', 'irdai', 'small savings', 'pension', 'tax slab', 'deduction',
  'bank', 'deposit', 'loan', 'tax'
];
const JUNK = [
  'exam', 'admission', 'result', 'registration', 'vacancy', 'recruitment', 'syllabus',
  'counselling', 'board exam', 'merit list', 'answer key', 'hall ticket', 'gujcet', 'neet', 'jee',
  'minister', 'shri', 'smt', 'justice', 'award', 'ceremony', 'inaugurat', 'condole', 'tribute'
];

const isGood = (it) => {
  const title = it.title.toLowerCase();
  const hay = (it.title + ' ' + it.desc).toLowerCase();
  if (!mustRe.some((k) => hay.includes(k))) return false;           // koi finance term
  if (!TITLE_MUST.some((k) => title.includes(k))) return false;     // title me finance term
  if (NOISE.some((k) => hay.includes(k))) return false;             // noise hatao
  if (NON_FINANCE.some((k) => hay.includes(k))) return false;       // entertainment hatao
  if (JUNK.some((k) => title.includes(k))) return false;            // exam/admission hatao
  if (it.title.length < 25) return false;
  return true;
};

// ---------- existing news ----------
let store = { version: 1, updatedOn: today, items: [] };
try { store = JSON.parse(await readFile(NEWS_FILE, 'utf8')); } catch (e) {}
const existing = Array.isArray(store.items) ? store.items : [];
// ek topic par din me max 2 news (SEBI/RBI ki same khabar 4 sources se na aaye)
const TOPICS = ['sebi', 'rbi', 'repo rate', 'ppf', 'nps', 'epf', 'gst', 'income tax', 'tds',
  'mutual fund', 'upi', 'credit card', 'home loan', 'insurance', 'fd', 'tax'];
function topicOf(title) {
  const s = String(title || '').toLowerCase();
  const hit = TOPICS.find((k) => s.includes(k));
  return hit || 'other';
}
const topicCount = {};
existing.forEach((x) => { const k = topicOf(x.title); topicCount[k] = (topicCount[k] || 0) + 1; });
const MAX_PER_TOPIC = 2;

const existingKeys = new Set(existing.map((x) => norm(x.title)));
const keptTitles = new Set(existing.map((x) => x.title));

// ---------- fetch ----------
const fresh = [];
const report = [];
for (const f of cfg.feeds || []) {
  const xml = await get(f.url);
  if (!xml) { report.push(f.name + ': fail'); continue; }
  const items = parseFeed(xml);
  report.push(f.name + ': ' + items.length + ' items');
  for (const it of items.slice(0, 25)) {
    if (!isGood(it)) continue;
    const key = norm(it.title);
    if (existingKeys.has(key)) continue;
    // same story doosre source se? similarity se pakdo
    const dup = [...keptTitles].some((t2) => {
      if (similarity(t2, it.title) >= 0.55) return true;
      // topic overlap: 2+ important words same = same story
      const A = tokens(t2);
      const B = tokens(it.title);
      let shared = 0;
      B.forEach((w) => { if (A.has(w) && w.length > 4) shared += 1; });
      return shared >= 2;
    });
    if (dup) continue;
    const topic = topicOf(it.title);
    if ((topicCount[topic] || 0) >= MAX_PER_TOPIC) continue;   // ek topic par max 2
    existingKeys.add(key);
    keptTitles.add(it.title);
    topicCount[topic] = (topicCount[topic] || 0) + 1;
    fresh.push({
      id: 'n-' + ts(it.pub) + '-' + key.split(' ').slice(0, 3).join('-').slice(0, 30),
      title: cleanTitle(it.title),
      summary: (function () {
        let s = plain(it.desc);
        const src = sourceOf(it.title);
        if (src) s = s.replace(new RegExp('\\s*' + src.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*$', 'i'), '');
        s = s.trim();
        // summary agar title hi hai to khaali chhod do
        if (similarity(s, it.title) >= 0.6) return '';
        return s.slice(0, 200);
      })(),
      source: sourceOf(it.title) || f.name,
      url: it.link,
      date: it.pub ? new Date(it.pub).toISOString().slice(0, 10) : today,
      t: ts(it.pub)
    });
  }
}

fresh.sort((a, b) => b.t - a.t);
fresh.forEach((x) => { delete x.t; });

const merged = [...fresh, ...existing]
  .sort((a, b) => String(b.date).localeCompare(String(a.date)))
  .slice(0, MAX_ITEMS);   // purane auto-delete

store = { version: 1, updatedOn: today, items: merged };
await writeFile(NEWS_FILE, JSON.stringify(store, null, 2) + '\n');

console.log('news: +' + fresh.length + ' new, total ' + merged.length + '/' + MAX_ITEMS);
console.log(report.join('\n'));
