/* js/core/content-sync.js — remote content (data/*.json) with cache + fallback */
window.FHContentSync = (() => {
  const CACHE_KEY = 'hisu_content_cache_v1';
  const FILES = [
    { key: 'articles', url: './data/articles.json' },
    { key: 'quizzes', url: './data/quizzes.json' },
    { key: 'glossary', url: './data/glossary.json' },
    { key: 'paths', url: './data/paths.json' },
    { key: 'notices', url: './data/notices.json' }
  ];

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

  function validArticles(j) {
    return j && Array.isArray(j.items) && j.items.length > 0 && Array.isArray(j.categories) && j.categories.length > 0;
  }
  function validItems(j) {
    return j && Array.isArray(j.items) && j.items.length > 0;
  }
  function validQuiz(j) {
    return j && j.items && typeof j.items === 'object' && Object.keys(j.items).length > 0;
  }

  function apply(key, json) {
    if (!json) return false;
    if (key === 'articles') {
      if (!validArticles(json)) return false;
      window.FHLearnContent = window.FHLearnContent || {};
      window.FHLearnContent.categories = json.categories;
      window.FHLearnContent.articles = json.items;
      window.FHLearnContent.updatedOn = json.updatedOn || window.FHLearnContent.updatedOn;
      return true;
    }
    if (key === 'quizzes') {
      if (!validQuiz(json)) return false;
      window.FHQuizData = json.items;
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
    if (key === 'notices') {
      if (!Array.isArray(json.items)) return false;
      window.FHNotices = json.items;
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

    // file:// par fetch nahi chalta — seedha bundled
    if (location.protocol === 'file:') {
      report.source = 'file (bundled)';
      return report;
    }

    const cache = readCache();
    let usedRemote = 0;
    let usedCache = 0;

    await Promise.all(FILES.map(async (f) => {
      const json = await fetchOne(f.url);
      if (json && apply(f.key, json)) {
        cache[f.key] = json;
        usedRemote += 1;
        report.files[f.key] = 'remote';
        return;
      }
      // remote fail -> cache
      if (cache[f.key] && apply(f.key, cache[f.key])) {
        usedCache += 1;
        report.files[f.key] = 'cache';
        return;
      }
      report.files[f.key] = 'bundled';
      if (json === null) report.errors.push(f.key + ': fetch failed');
      else report.errors.push(f.key + ': invalid data');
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
