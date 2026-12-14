/* js/rates.js — govt rates loader: remote -> cache -> bundled */
window.FHRates = (() => {
  const CACHE_KEY = 'hisu_rates_v1';
  const REMOTE_LOCAL = './rates.json';
  const REMOTE_PAGES = 'https://mohit31003.github.io/Hisu-app/src/rates.json';

  // APK (Capacitor) me app apne andar se chalti hai — wahan local rates build ke waqt ka
  // purana copy hota hai, isliye wahan GitHub Pages se fetch karte hain.
  function remoteUrl() {
    const h = location.hostname;
    if (location.protocol === 'https:' && (h === 'localhost' || h === '127.0.0.1')) return REMOTE_PAGES;
    return REMOTE_LOCAL;
  }

  let remote = null;

  function readCache() {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function active() {
    return remote || readCache() || window.FHRatesBundled || {};
  }

  function dig(obj, path) {
    return path.split('.').reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), obj);
  }

  function get(path, fallback) {
    const fromActive = dig(active(), path);
    if (fromActive !== undefined && fromActive !== null) return fromActive;
    const fromBundled = dig(window.FHRatesBundled || {}, path);
    if (fromBundled !== undefined && fromBundled !== null) return fromBundled;
    return fallback;
  }

  function updatedOn() {
    return active().updatedOn || 'bundled';
  }

  function source() {
    if (remote) return 'live';
    return readCache() ? 'cached' : 'bundled';
  }

  async function refresh() {
    // file:// par browser network call block karta hai — bundled rates hi chalenge
    if (typeof location !== 'undefined' && location.protocol === 'file:') return false;
    try {
      const res = await fetch(remoteUrl() + '?v=' + Date.now(), { cache: 'no-store' });
      if (!res || !res.ok) return false;
      const data = await res.json();
      if (!data || typeof data.version !== 'number' || !data.savings) return false;
      remote = data;
      try { localStorage.setItem(CACHE_KEY, JSON.stringify(data)); } catch (e) {}
      return true;
    } catch (e) {
      return false;      // offline ya file:// — purana rate chalta rahega
    }
  }

  return { get, refresh, updatedOn, source };
})();
