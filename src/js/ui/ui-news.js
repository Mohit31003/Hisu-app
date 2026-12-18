/* js/ui/ui-news.js — news list (Home ke 3 latest + poora screen) */
window.FHUINews = (() => {
  const BACK = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // summary me kabhi kabhi HTML aa jata hai — hata do
  function plain(s) {
    return String(s || '')
      .replace(/<[^>]*>/g, ' ')
      .replace(/<[^>]*$/, ' ')
      .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
      .replace(/\s+/g, ' ').trim();
  }

  function fmtDate(d) {
    const s = String(d == null ? '' : d);
    const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) {
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return Number(m[3]) + ' ' + months[Number(m[2]) - 1] + ' ' + m[1];
    }
    return s;
  }

  function items() {
    const d = window.FHNews || { items: [] };
    return (d.items || []).slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
  }

  function render(container, opts) {
    const { onBack } = opts || {};
    const list = items();

    container.innerHTML = `
      <div class="calc-card">
        <div class="calc-header">
          <div class="calc-title-group">
            <button type="button" id="nwBack" class="back-btn" aria-label="Back">${BACK}</button>
            <h2 class="calc-title">News</h2>
          </div>
        </div>
        <div class="nw-note">Finance news that affects your money. Open the source link for the full story.</div>
        <div class="nw-list">
          ${list.map((n) => `
            <a class="nw-row" href="${esc(n.url || '#')}" target="_blank" rel="noopener">
              <div class="nw-title">${esc(n.title)}</div>
              ${n.summary ? `<div class="nw-sum">${esc(plain(n.summary))}</div>` : ''}
              <div class="nw-meta">${esc(n.source || '')}${n.date ? ' · ' + esc(fmtDate(n.date)) : ''}</div>
            </a>
          `).join('') || '<div class="nw-empty">No news yet. It refreshes at 8 AM and 6 PM every day.</div>'}
        </div>
      </div>
    `;

    container.querySelector('#nwBack').addEventListener('click', onBack);
  }

  return { render, items };
})();
