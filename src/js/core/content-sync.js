/* js/core/content-sync.js — remote content (data/*.json) with cache + fallback */
window.FHContentSync = (() => {
  const CACHE_KEY = 'hisu_content_cache_v1';
  const REMOTE_BASE = 'https://mohit31003.github.io/Hisu-app/src/data/';
  const FILES = ['articles', 'quizzes', 'quizcats', 'glossary', 'paths', 'notices', 'picks', 'bankrates', 'govtrates', 'keydates'];

  // APK (Capacitor) me app apne andar se chalti hai — wahan ./data/ build ke waqt ka
  // purana copy hota hai. Isliye wahan remote URL se fetch karte hain.
  function base() {
    const h = location.hostname;
    const local = location.protocol === 'file:' || h === 'localhost' || h === '127.0.0.1' || h === '';
    // Capacitor Android/iOS localhost se serve karta hai -> remote
    if (location.protocol === 'file:') return null;      // bundled
    if (h === 'localhost' || h === '127.0.0.1') return REMOTE_BASE;
    return './data/';
  }

  function readCache() {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      const v = raw ? JSON.parse(raw) : {};
      return v && typeof v === 'object' ? v : {};
    } catch (e) { return {}; }
  }

  function writeCache(obj) {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(obj)); } catch (e) {}
  }

  // draft ya future publishOn wale articles app me nahi dikhte
  function isVisible(a) {
    if (!a) return false;
    if (a.status === 'draft') return false;
    if (a.publishOn) {
      const d = new Date(a.publishOn + 'T00:00:00');
      if (!isNaN(d) && d.getTime() > Date.now()) return false;
    }
    return true;
  }

  function validArticles(j) {
    return j && Array.isArray(j.items) && j.items.length > 0 && Array.isArray(j.categories) && j.categories.length > 0;
  }
  // expiry wale notices app me nahi dikhte
  function liveNotices(items) {
    const today = new Date().toISOString().slice(0, 10);
    return (items || []).filter((n) => !n.expiresOn || n.expiresOn >= today);
  }

  function validItems(j) {
    return j && Array.isArray(j.items) && j.items.length > 0;
  }
  function validQuiz(j) {
    if (!j || !j.items) return false;
    if (Array.isArray(j.items)) return j.items.length > 0;
    return typeof j.items === 'object' && Object.keys(j.items).length > 0;
  }

  // quizzes.json: items = [{ id, title, label, questions }]
  function applyQuizzes(json) {
    const items = json.items;
    if (!Array.isArray(items)) return false;
    const map = {};
    const labels = {};
    items.forEach((q) => {
      if (!q || !q.id || !Array.isArray(q.questions)) return;
      map[q.id] = q.questions;
      if (q.label) labels[q.id] = q.label;
    });
    window.FHQuizList = items;
    window.FHQuizData = map;
    window.FHQuizLabels = labels;
    return Object.keys(map).length > 0;
  }

  function apply(key, json) {
    if (!json) return false;
    if (key === 'articles') {
      if (!validArticles(json)) return false;
      window.FHLearnContent = window.FHLearnContent || {};
      window.FHLearnContent.categories = json.categories;
      window.FHLearnContent.articles = json.items.filter(isVisible);
      window.FHLearnContent.updatedOn = json.updatedOn || window.FHLearnContent.updatedOn;
      return true;
    }
    if (key === 'quizzes') {
      if (!validQuiz(json)) return false;
      return applyQuizzes(json);
    }
    if (key === 'quizcats') {
      if (!json || !Array.isArray(json.items)) return false;
      window.FHQuizCats = json.items;
      return true;
    }
    if (key === 'glossary') {
      if (!validItems(json)) return false;
      window.FHGlossary = json.items;
      return true;
    }
    if (key === 'paths') {
      if (!validItems(json)) return false;
      window.FHLearnPaths = json.items;
      return true;
    }
    if (['credit-cards', 'home-loans', 'savings-accounts', 'insurance'].indexOf(key) !== -1) {
      if (!json || !Array.isArray(json.items)) return false;
      window.FHRateSets = window.FHRateSets || {};
      window.FHRateSets[key] = json;
      return true;
    }
    if (key === 'picks') {
      if (!json || !Array.isArray(json.items)) return false;
      window.FHPicks = json;
      return true;
    }
    if (key === 'bankrates') {
      if (!json || !Array.isArray(json.banks)) return false;
      window.FHBankRates = json;
      return true;
    }
    if (key === 'govtrates') {
      if (!json || !json.savings) return false;
      window.FHGovRates = json;
      // FHRates ek API object hai (rates.js) — usko overwrite NAHI karna.
      // Uska cache hi bhar do taaki FHRates.get() naye rate padhe.
      try { localStorage.setItem('hisu_rates_v1', JSON.stringify(json)); } catch (e) {}
      return true;
    }
    if (key === 'keydates') {
      if (!Array.isArray(json.items)) return false;
      window.FHKeyDates = json.items;
      return true;
    }
    if (key === 'notices') {
      if (!Array.isArray(json.items)) return false;
      window.FHNotices = liveNotices(json.items);
      return true;
    }
    return false;
  }

  async function fetchOne(url) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4000);
    try {
      const res = await fetch(url + '?t=' + Date.now(), { cache: 'no-store', signal: ctrl.signal });
      if (!res.ok) return null;
      return await res.json();
    } catch (e) {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  // app start par ek baar — remote se naya content, warna cache, warna bundled
  async function sync() {
    const report = { source: 'bundled', files: {}, errors: [] };

    const BASE = base();
    // file:// par fetch nahi chalta — seedha bundled
    if (!BASE) {
      report.source = 'file (bundled)';
      return report;
    }
    report.base = BASE;

    const cache = readCache();
    let usedRemote = 0;
    let usedCache = 0;

    await Promise.all(FILES.map(async (key) => {
      const url = BASE + key + '.json';
      const json = await fetchOne(url);
      if (json && apply(key, json)) {
        cache[key] = json;
        usedRemote += 1;
        report.files[key] = 'remote';
        return;
      }
      // remote fail -> cache
      if (cache[key] && apply(key, cache[key])) {
        usedCache += 1;
        report.files[key] = 'cache';
        return;
      }
      report.files[key] = 'bundled';
      if (json === null) report.errors.push(key + ': fetch failed');
      else report.errors.push(key + ': invalid data');
    }));

    if (usedRemote || usedCache) writeCache(cache);

    const kinds = Object.values(report.files);
    const allRemote = kinds.every((k) => k === 'remote');
    const allBundled = kinds.every((k) => k === 'bundled');
    report.source = allRemote ? 'remote' : (allBundled ? 'bundled' : 'mixed');
    return report;
  }

  function clearCache() {
    try { localStorage.removeItem(CACHE_KEY); } catch (e) {}
  }

  return { sync, clearCache };
})();
