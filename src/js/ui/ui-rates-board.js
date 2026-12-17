/* js/ui/ui-rates-board.js - Best Rates board */
window.FHUIRatesBoard = (() => {
  const money = (v) => (window.FHFormat ? window.FHFormat.money(v) : 'Rs ' + Math.round(v || 0).toLocaleString('en-IN'));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let tab = 'fd';
  let amount = 500000;
  let tenure = 3;

  const SETS = [
    { id: 'fd', label: 'FD' },
    { id: 'credit-cards', label: 'Cards' },
    { id: 'home-loans', label: 'Loans' },
    { id: 'savings-accounts', label: 'Savings' },
    { id: 'insurance', label: 'Insurance' }
  ];

  function banks() {
    const b = window.FHBankRates || { banks: [] };
    return (b.banks || []).map((x) => {
      const r = x.rates || {};
      const best = Math.max(...Object.values(r).filter((v) => typeof v === 'number'), 0);
      return { id: x.id, name: x.name, sub: (x.type || 'Bank') + ' · 3 years', rate: r['3y'] || best, best, min: x.minDeposit || 0, url: x.url || '' };
    }).sort((a, b) => b.best - a.best);
  }

  function setRows(setId) {
    const sets = window.FHRateSets || {};
    const d = sets[setId] || { items: [] };
    const asc = d.sortDir === 'asc';
    return (d.items || []).slice().sort((a, b) => {
      const x = Number(a.score) || 0, y = Number(b.score) || 0;
      return asc ? x - y : y - x;
    });
  }

  function rows() {
    if (tab === 'fd') return banks();
    return setRows(tab);
  }

  function maturity(rate) { return amount * Math.pow(1 + (rate || 0) / 100, tenure || 1); }

  function render(container, opts) {
    const o = opts || {};
    const list = rows();
    const isFd = tab === 'fd';
    const top = list.slice(0, 3);
    const rest = list.slice(3);
    const bestFd = banks()[0];
    const bestCard = setRows('credit-cards')[0];

    container.innerHTML = `
      <div class="page-head" style="padding:0 0 8px;">
        <h1 class="page-title" style="font-size:26px;">Best Rates</h1>
        <p class="page-sub">Compare top FDs, cards, loans and more</p>
      </div>

      <div class="best-strip">
        <div class="best-head"><span>Best today</span><span>${esc((window.FHBankRates || {}).updatedOn || '')}</span></div>
        ${bestFd ? `<div class="best-row">
          <div class="best-ic">FD</div>
          <div class="best-main"><div class="best-name">Fixed Deposit</div>
            <div class="best-val">${bestFd.best}%</div>
            <div class="best-name">${esc(bestFd.name)}</div></div>
          <button class="best-view" data-cat="fd">View</button>
        </div>` : ''}
        ${bestCard ? `<div class="best-row">
          <div class="best-ic">C</div>
          <div class="best-main"><div class="best-name">Card</div>
            <div class="best-val">${esc(bestCard.highlight || '')}</div>
            <div class="best-name">${esc(bestCard.name)}</div></div>
          <button class="best-view" data-cat="credit-cards">View</button>
        </div>` : ''}
      </div>

      <div class="cat-tabs">
        ${SETS.map((s) => `<button class="cat-tab ${s.id === tab ? 'on' : ''}" data-cat="${s.id}">${s.label}</button>`).join('')}
      </div>

      <div class="inputs">
        <div class="field"><label>${isFd ? 'Amount' : 'Your budget'}</label>
          <input id="rbAmount" type="number" inputmode="numeric" value="${amount}" /></div>
        <div class="field"><label>${isFd ? 'Tenure (years)' : 'Tenure'}</label>
          <input id="rbTenure" type="number" inputmode="numeric" value="${tenure}" /></div>
      </div>

      <div class="section-label" style="margin:6px 0;">Best for you</div>
      ${top.map((r, i) => `
        <div class="rate-card">
          <div class="rate-top">
            <div class="bank-logo">${esc((r.name || '').slice(0, 2).toUpperCase())}</div>
            <div><div class="rate-name">${esc(r.name)}</div><div class="rate-sub">${esc(r.sub || '')}</div></div>
            ${i === 0 ? '<span class="rate-badge">Best rate</span>' : ''}
          </div>
          <div class="rate-mid">
            <div class="rate-big">${isFd ? (r.rate || 0) + '%' : esc(r.highlight || '')}${isFd ? '<small>p.a.</small>' : ''}</div>
            ${isFd ? `<div class="rate-side"><div class="rate-side-lbl">Maturity value</div><div class="rate-side-val">${money(maturity(r.rate))}</div></div>` : ''}
          </div>
          <div class="rate-bottom">
            <div class="rate-min">${isFd && r.min ? 'Min amount ' + money(r.min) : esc(((r.details || [])[0] || {}).label || '')}</div>
            <button class="apply" data-apply="${esc(r.id || r.name)}">Apply</button>
          </div>
        </div>`).join('') || '<div class="tools-card"><div class="empty-state"><div class="empty-title">No options yet</div></div></div>'}

      ${rest.length ? `<div class="section-label" style="margin:10px 0 6px;">More options</div>
        ${rest.map((r) => `<div class="more-row" data-detail="${esc(r.id || r.name)}">
          <span class="bank-logo">${esc((r.name || '').slice(0, 2).toUpperCase())}</span>
          <span class="more-name">${esc(r.name)}</span>
          <span class="more-val">${isFd ? (r.best || 0) + '%' : esc(r.highlight || '')}</span>
          <span class="row-arrow">›</span>
        </div>`).join('')}` : ''}

      <button type="button" id="rbBankRates" class="more-row" style="margin-top:6px;">
        <span class="bank-logo">12</span>
        <span class="more-name">All bank FD rates</span>
        <span class="row-arrow">›</span>
      </button>

      <p class="rate-note" style="text-align:center;padding:8px 0;">Ranked by rate only. HISU may earn a commission when you apply.</p>
    `;

    const bankBtn = container.querySelector('#rbBankRates');
    if (bankBtn) bankBtn.addEventListener('click', () => { if (o.onOpenBankRates) o.onOpenBankRates(); });

    container.querySelectorAll('[data-cat]').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.cat; render(container, opts); }));
    container.querySelectorAll('[data-detail]').forEach((b) => b.addEventListener('click', () => { if (o.onNotify) o.onNotify('Full details coming soon'); }));
    container.querySelectorAll('[data-apply]').forEach((b) => b.addEventListener('click', () => { if (o.onNotify) o.onNotify('Partner link not connected yet'); }));
    const a = container.querySelector('#rbAmount');
    if (a) a.addEventListener('change', () => { amount = Number(a.value) || 0; render(container, opts); });
    const t = container.querySelector('#rbTenure');
    if (t) t.addEventListener('change', () => { tenure = Number(t.value) || 1; render(container, opts); });
  }

  return { render };
})();
