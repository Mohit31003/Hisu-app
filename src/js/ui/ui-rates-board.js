/* js/ui/ui-rates-board.js — Best Rates: FD + Savings */
window.FHUIRatesBoard = (() => {
  const money = (v) => (window.FHFormat ? window.FHFormat.money(v) : 'Rs ' + Math.round(v || 0).toLocaleString('en-IN'));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const GROUPS = [
    { id: 'all', label: 'All' },
    { id: 'public', label: 'Public' },
    { id: 'private', label: 'Private' },
    { id: 'small-finance', label: 'Small finance' },
    { id: 'corporate', label: 'Corporate' }
  ];
  const GROUP_LABEL = { public: 'Public', private: 'Private', 'small-finance': 'Small Finance', corporate: 'Corporate', foreign: 'Foreign', 'post-office': 'Post Office' };

  let tab = 'fd';
  let group = 'all';
  let amount = 500000;
  let tenure = 3;

  function data() { return window.FHBankRates || { banks: [], updatedOn: '', note: '' }; }
  function banks() { return data().banks || []; }

  function rateFor(b, years) {
    const f = b.fd || {};
    return Number(f[years + 'y']) || 0;
  }

  function bestSpecial(b) {
    const list = (b.special || []).slice().sort((x, y) => (y.rate || 0) - (x.rate || 0));
    return list[0] || null;
  }

  function list() {
    const rows = banks().filter((b) => group === 'all' || b.group === group);
    if (tab === 'fd') {
      return rows.map((b) => ({ ...b, rate: rateFor(b, tenure), specialBest: bestSpecial(b) }))
        .filter((b) => b.rate > 0)
        .sort((a, b) => b.rate - a.rate);
    }
    return rows.map((b) => ({ ...b, rate: Number(b.savings) || 0 }))
      .filter((b) => b.rate > 0)
      .sort((a, b) => b.rate - a.rate);
  }

  function maturity(rate) { return amount * Math.pow(1 + (rate || 0) / 100, tenure || 1); }

  function badge(b) {
    if (b.group === 'corporate') return b.rating ? esc(b.rating) : 'Corporate';
    if (b.insured) return 'DICGC ₹5L';
    return '';
  }

  function card(b, i) {
    const isFd = tab === 'fd';
    const sp = isFd ? b.specialBest : null;
    const better = sp && sp.rate > b.rate;
    return `
      <div class="rate-card">
        <div class="rate-top">
          <div class="bank-logo">${esc((b.name || '').slice(0, 2).toUpperCase())}</div>
          <div>
            <div class="rate-name">${esc(b.name)}</div>
            <div class="rate-sub">${esc(GROUP_LABEL[b.group] || 'Bank')}${isFd ? ' · ' + tenure + ' years' : ' · Savings'}</div>
          </div>
          ${i === 0 ? '<span class="rate-badge">Best rate</span>' : (badge(b) ? `<span class="rate-badge">${badge(b)}</span>` : '')}
        </div>

        <div class="rate-mid">
          <div class="rate-big">${b.rate}%${isFd ? '<small>p.a.</small>' : ''}</div>
          ${isFd ? `<div class="rate-side"><div class="rate-side-lbl">Maturity value</div><div class="rate-side-val">${money(maturity(b.rate))}</div></div>` : ''}
        </div>

        ${isFd && sp ? `<button type="button" class="rate-special" data-special="${esc(b.id)}">
          <span>${better ? 'Better' : 'Special'}: <strong>${sp.rate}%</strong> @ ${esc(sp.label || sp.days + ' days')}</span>
          <span>›</span>
        </button>` : ''}

        <div class="rate-bottom">
          <div class="rate-min">
            ${isFd && b.minDeposit ? 'Min ' + money(b.minDeposit) : ''}
            ${b.seniorExtra ? ' · Senior +' + b.seniorExtra + '%' : ''}
            ${b.premature ? ' · ' + esc(b.premature) : ''}
          </div>
          <button class="apply" data-apply="${esc(b.id)}">${b.partner ? 'Apply' : 'Visit bank'}</button>
        </div>
      </div>`;
  }

  function render(container, opts) {
    const o = opts || {};
    const rows = list();
    const top = rows.slice(0, 3);
    const rest = rows.slice(3);
    const d = data();

    container.innerHTML = `
      <div class="page-head">
        <h1 class="page-title">Best Rates</h1>
        <p class="page-sub">Compare FD and savings rates from ${banks().length} banks</p>
      </div>

      <div class="cat-tabs">
        <button class="cat-tab ${tab === 'fd' ? 'on' : ''}" data-tab="fd">FD</button>
        <button class="cat-tab ${tab === 'savings' ? 'on' : ''}" data-tab="savings">Savings</button>
      </div>

      ${tab === 'fd' ? `
        <div class="inputs">
          <div class="field"><label>Amount</label><input id="rbAmount" type="number" inputmode="numeric" value="${amount}" /></div>
          <div class="field"><label>Tenure (years)</label><input id="rbTenure" type="number" inputmode="numeric" value="${tenure}" /></div>
        </div>` : ''}

      <div class="cat-tabs" style="margin-top:2px;">
        ${GROUPS.map((g) => `<button class="cat-tab ${group === g.id ? 'on' : ''}" data-group="${g.id}">${g.label}</button>`).join('')}
      </div>

      <div class="section-label" style="margin:8px 0 6px;">Best for you</div>
      ${top.map(card).join('') || '<div class="tools-card"><div class="empty-state"><div class="empty-title">No rates yet</div></div></div>'}

      ${rest.length ? `<div class="section-label" style="margin:10px 0 6px;">More options</div>
        ${rest.map((b) => `<button class="more-row" data-apply="${esc(b.id)}">
          <span class="bank-logo">${esc((b.name || '').slice(0, 2).toUpperCase())}</span>
          <span class="more-name">${esc(b.name)}</span>
          <span class="more-val">${b.rate}%</span>
          <span class="row-arrow">›</span>
        </button>`).join('')}` : ''}

      <p class="rate-note" style="text-align:center;padding:8px 0;">
        ${esc(d.note || 'Ranked by rate only. HISU may earn a commission on some links.')}
        ${d.updatedOn ? '<br/>Rates checked ' + esc(d.updatedOn) : ''}
      </p>
    `;

    container.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.tab; render(container, opts); }));
    container.querySelectorAll('[data-group]').forEach((b) => b.addEventListener('click', () => { group = b.dataset.group; render(container, opts); }));

    const a = container.querySelector('#rbAmount');
    if (a) a.addEventListener('change', () => { amount = Number(a.value) || 0; render(container, opts); });
    const t = container.querySelector('#rbTenure');
    if (t) t.addEventListener('change', () => { tenure = Number(t.value) || 1; render(container, opts); });

    container.querySelectorAll('[data-special]').forEach((b) => b.addEventListener('click', () => {
      const bank = banks().filter((x) => x.id === b.dataset.special)[0];
      const sp = bank && bestSpecial(bank);
      if (sp && o.onNotify) o.onNotify(sp.rate + '% for ' + (sp.label || sp.days + ' days'));
    }));

    container.querySelectorAll('[data-apply]').forEach((b) => b.addEventListener('click', () => {
      const bank = banks().filter((x) => x.id === b.dataset.apply)[0];
      if (bank && bank.url) { window.open(bank.url, '_blank', 'noopener'); return; }
      if (o.onNotify) o.onNotify(bank && bank.partner ? 'Partner link coming soon' : 'Bank website coming soon');
    }));
  }

  return { render };
})();
