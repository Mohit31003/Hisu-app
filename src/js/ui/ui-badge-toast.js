/* js/ui/ui-badge-toast.js — small celebration when a badge unlocks */
window.FHBadgeToast = (() => {
  const KEY = 'hisu_badges_seen_v1';
  let queue = [];
  let busy = false;

  function seen() {
    try {
      const raw = localStorage.getItem(KEY);
      const v = raw ? JSON.parse(raw) : [];
      return Array.isArray(v) ? v : [];
    } catch (e) { return []; }
  }

  function markSeen(ids) {
    try { localStorage.setItem(KEY, JSON.stringify(ids)); } catch (e) {}
  }

  function ensureHost() {
    let host = document.getElementById('badgeToastHost');
    if (!host) {
      host = document.createElement('div');
      host.id = 'badgeToastHost';
      host.className = 'badge-toast-host';
      document.body.appendChild(host);
    }
    return host;
  }

  function next() {
    if (busy || !queue.length) return;
    const badge = queue.shift();
    busy = true;

    const host = ensureHost();
    const el = document.createElement('div');
    el.className = 'badge-toast';
    el.innerHTML = `
      <span class="bt-tick">✓</span>
      <span class="bt-body">
        <span class="bt-kicker">Badge unlocked</span>
        <span class="bt-title">${badge.title}</span>
        <span class="bt-desc">${badge.desc}</span>
      </span>
    `;
    host.appendChild(el);

    // animate in
    requestAnimationFrame(() => el.classList.add('in'));

    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      el.classList.remove('in');
      el.classList.add('out');
      setTimeout(() => {
        if (el.parentNode) el.parentNode.removeChild(el);
        busy = false;
        next();
      }, 260);
    };

    el.addEventListener('click', close);
    setTimeout(close, 3400);
  }

  function earnedList() {
    if (!window.FHAchievements) return [];
    return window.FHAchievements.badges().filter((b) => b.earned);
  }

  // app start par: jo pehle se mile hue hain unhe chupchap seen kar do
  function init() {
    const earned = earnedList();
    if (!earned.length) return;
    markSeen(earned.map((b) => b.id));
  }

  // action ke baad: naye badges celebrate karo
  function check() {
    if (!window.FHAchievements) return 0;
    const earned = earnedList();
    const already = seen();
    const fresh = earned.filter((b) => already.indexOf(b.id) === -1);

    markSeen(earned.map((b) => b.id));

    if (!fresh.length) return 0;
    queue = queue.concat(fresh.slice(0, 3));
    next();
    return fresh.length;
  }

  return { check, init };
})();
