/* js/ui-notice.js — header bell, last 5 updates, red dot */
window.FHUINotice = (() => {
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const BACK = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`;
  const SEEN_KEY = 'hisu_notice_seen_v1';
  const REM_SEEN_KEY = 'hisu_rem_seen_v1';

  function notices() {
    return (window.FHNotices || []).slice().sort((a, b) => (a.date < b.date ? 1 : -1));
  }

  function seen() {
    try { return JSON.parse(localStorage.getItem(SEEN_KEY) || '[]'); } catch (e) { return []; }
  }

  function markSeen() {
    try { localStorage.setItem(SEEN_KEY, JSON.stringify(notices().map((n) => n.id))); } catch (e) {}
  }

  function unread() {
    const s = seen();
    return notices().filter((n) => s.indexOf(n.id) === -1);
  }

  function remSeen() {
    try { return JSON.parse(localStorage.getItem(REM_SEEN_KEY) || '[]'); } catch (e) { return []; }
  }

  function reminderKey(i) {
    const d = i.date instanceof Date ? i.date.toISOString().slice(0, 10) : String(i.date);
    return i.kind + '|' + i.title + '|' + d;
  }

  function unreadReminders() {
    const s = remSeen();
    return soonItems(5).filter((i) => s.indexOf(reminderKey(i)) === -1);
  }

  function markRemSeen() {
    try {
      const keys = soonItems(5).map(reminderKey);
      const merged = remSeen().concat(keys.filter((k) => remSeen().indexOf(k) === -1));
      localStorage.setItem(REM_SEEN_KEY, JSON.stringify(merged.slice(-80)));
    } catch (e) {}
  }

  // dot = unread notices ya unread reminders
  function refreshDot() {
    const dot = document.getElementById('bellDot');
    if (!dot) return;
    const total = unread().length + unreadReminders().length;
    dot.hidden = total === 0;
  }

  function itemHTML(n) {
    return `
      <button type="button" class="bell-item" data-notice="${n.id}">
        <span class="bell-item-top">
          <span class="notice-kind ${esc(n.kind || 'update')}">${esc(n.kind || 'UPDATE')}</span>
          <span class="notice-date">${esc(n.date || n.publishedOn || '')}</span>
        </span>
        <span class="bell-item-title">${n.title}</span>
      </button>
    `;
  }

  // agle 5 din ke reminders (EMI, maturity, deposit, tax)
  function soonItems(days) {
    if (!window.FHReminders) return [];
    try {
      return window.FHReminders.build()
        .filter((i) => i.days <= (days || 5))
        .slice(0, 5)
        .map((i) => ({
          id: 'rem-' + i.kind + '-' + i.title,
          kind: i.kind === 'emi' ? 'emi due' : i.kind,
          date: i.days === 0 ? 'today' : 'in ' + i.days + 'd',
          title: i.title + ' · ' + i.sub,
          reminder: true
        }));
    } catch (e) { return []; }
  }

  let bound = false;

  function renderBell(opts) {
    const btn = document.getElementById('bellBtn');
    const dot = document.getElementById('bellDot');
    const panel = document.getElementById('bellPanel');
    if (!btn || !panel) return;

    const unreadCount = unread().length;
    refreshDot();

    function close() {
      panel.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
    }

    function open() {
      const list = notices().slice(0, 5);
      const soon = soonItems(5);
      panel.innerHTML = `
        <div class="bell-head">
          <span>Updates</span>
          ${(unreadCount + unreadReminders().length) ? `<span class="bell-new">${unreadCount + unreadReminders().length} new</span>` : ''}
        </div>
        ${list.length ? list.map(itemHTML).join('') : '<div class="bell-empty">No updates yet</div>'}

        ${soon.length ? `
          <div class="bell-head" style="border-top:1px solid var(--border);margin-top:4px;padding-top:10px;">
            <span>Coming up · next 5 days</span>
          </div>
          ${soon.map(itemHTML).join('')}
        ` : ''}

        <button type="button" class="bell-all" id="bellSeeAll">See all updates ›</button>
      `;
      panel.hidden = false;
      btn.setAttribute('aria-expanded', 'true');

      // red dot hat jaye (notices + reminders dono)
      markSeen();
      markRemSeen();
      if (dot) dot.hidden = true;

      panel.querySelectorAll('[data-notice]').forEach((el) => {
        el.addEventListener('click', () => {
          const id = el.dataset.notice;
          const reminder = soon.filter((x) => x.id === id)[0];
          close();
          if (reminder) { if (opts.onOpenReminders) opts.onOpenReminders(); return; }
          const n = notices().filter((x) => x.id === id)[0];
          if (n && opts.onOpenNotice) opts.onOpenNotice(n);
        });
      });

      const all = panel.querySelector('#bellSeeAll');
      if (all) all.addEventListener('click', () => { close(); if (opts.onSeeAll) opts.onSeeAll(); });
    }

    if (!bound) {
      bound = true;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (panel.hidden) open(); else close();
      });
    }

    document.addEventListener('click', (e) => {
      if (!panel.hidden && !panel.contains(e.target) && e.target !== btn && !btn.contains(e.target)) close();
    });
  }

  function page(container, { onBack }) {
    const list = notices();
    container.innerHTML = `
      <div class="calc-card">
        <div class="calc-header">
          <div class="calc-title-group">
            <button type="button" id="noticeBack" class="back-btn" aria-label="Back">${BACK}</button>
            <h2 class="calc-title">Updates</h2>
          </div>
        </div>
        ${list.length ? list.map((n) => `
          <div class="notice-card">
            <div class="notice-card-top">
              <span class="notice-kind ${esc(n.kind || 'update')}">${esc(n.kind || 'UPDATE')}</span>
              <span class="notice-date">${esc(n.date || n.publishedOn || '')}</span>
            </div>
            <div class="notice-title">${n.title}</div>
            <div class="notice-body">${n.body}</div>
          </div>
        `).join('') : `<div class="empty-state"><div class="empty-title">No updates</div></div>`}
      </div>
    `;
    container.querySelector('#noticeBack').addEventListener('click', onBack);
  }

  return { renderBell, page, unread, refreshDot };
})();
