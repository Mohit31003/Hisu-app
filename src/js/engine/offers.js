/* js/engine/offers.js — affiliate offers: load, rules, click tracking (no personal data) */
window.FHOffers = (() => {
  const URL_LOCAL = './affiliate.json';
  const URL_PAGES = 'https://mohit31003.github.io/Hisu-app/src/affiliate.json';

  // APK (Capacitor) apne andar se chalti hai — wahan local copy purani hoti hai
  function url() {
    const h = location.hostname;
    if (location.protocol === 'https:' && (h === 'localhost' || h === '127.0.0.1')) return URL_PAGES;
    return URL_LOCAL;
  }
  const DAY = 86400000;
  const DISMISS_DAYS = 3;      // X dabane par sirf 3 din chhupti hai
  const REPEAT_DAYS = 7;      // ek surface par itne din me ek baar
  const MAX_PER_SURFACE = 1;

  let cache = null;
  const sessionPick = {};   // surface -> offer (ek session me wahi offer dikhe)

  function state() {
    try {
      const raw = localStorage.getItem('hisu_offers_state_v1');
      const v = raw ? JSON.parse(raw) : {};
      return v && typeof v === 'object' ? v : {};
    } catch (e) { return {}; }
  }

  function saveState(next) {
    try { localStorage.setItem('hisu_offers_state_v1', JSON.stringify(next)); } catch (e) {}
  }

  function enabled() {
    const s = state();
    return s.enabled !== false;
  }

  function setEnabled(on) {
    const s = state();
    s.enabled = !!on;
    saveState(s);
  }

  function data() {
    if (cache) return cache;
    cache = window.FHAffiliateDefaults || { offers: [], disclosure: '' };
    return cache;
  }

  // app khulte waqt ek baar — remote file, offline par bundled fallback
  async function refresh() {
    // file:// par fetch support nahi — chupchap bundled fallback
    if (location.protocol === 'file:') return false;
    try {
      const res = await fetch(url() + '?t=' + Date.now(), { cache: 'no-store' });
      if (!res.ok) return false;
      const json = await res.json();
      if (json && Array.isArray(json.offers)) {
        cache = json;
        return true;
      }
    } catch (e) { /* offline — bundled rahega */ }
    return false;
  }

  function allActive() {
    return (data().offers || []).filter((o) => o && o.active !== false && o.url);
  }

  // surface ke liye offers: rules lagakar max 1
  function forSurface(surface) {
    // is session me pehle chuna hua offer wahi rahega (re-render par gayab na ho)
    if (sessionPick[surface]) {
      const s = state();
      const d = (s.dismissed || {})[sessionPick[surface].id];
      if (d && (Date.now() - d) < DISMISS_DAYS * DAY) return [];
      return [sessionPick[surface]];
    }
    if (!enabled()) return [];
    const s = state();
    const dismissed = s.dismissed || {};
    const lastShown = s.lastShown || {};
    const now = Date.now();

    if (lastShown[surface] && (now - lastShown[surface]) < REPEAT_DAYS * DAY) return [];

    const list = allActive().filter((o) => {
      const surfaces = o.surfaces || [];
      if (surfaces.indexOf(surface) === -1) return false;
      const d = dismissed[o.id];
      if (d && (now - d) < DISMISS_DAYS * DAY) return false;
      return true;
    }).sort((a, b) => (b.priority || 0) - (a.priority || 0));

    return list.slice(0, MAX_PER_SURFACE);
  }

  function pick(surface, offer) {
    if (offer) sessionPick[surface] = offer;
  }

  function markShown(surface) {
    const s = state();
    s.lastShown = s.lastShown || {};
    s.lastShown[surface] = Date.now();
    saveState(s);
  }

  function dismiss(id) {
    const s = state();
    s.dismissed = s.dismissed || {};
    s.dismissed[id] = Date.now();
    saveState(s);
  }

  function click(id, surface) {
    const s = state();
    s.clicks = s.clicks || {};
    s.clicks[id] = (s.clicks[id] || 0) + 1;
    s.lastShown = s.lastShown || {};
    s.lastShown[surface] = Date.now();
    saveState(s);
  }

  function disclosure() {
    return (data().disclosure || 'HISU may earn a commission from some links.');
  }

  return { refresh, forSurface, markShown, pick, dismiss, click, enabled, setEnabled, disclosure, allActive };
})();
