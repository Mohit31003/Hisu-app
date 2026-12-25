/* js/ui/ui-rates-board.js — Best Rates (FD + Savings) */
window.FHUIRatesBoard = (() => {
  const money = (v) => (window.FHFormat ? window.FHFormat.money(v) : 'Rs ' + Math.round(v || 0).toLocaleString('en-IN'));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));

  const GROUPS = [
    { id: 'all', label: 'All' },
    { id: 'public', label: 'Public' },
    { id: 'private', label: 'Private' },
    { id: 'small-finance', label: 'Small finance' },
    { id: 'corporate', label: 'Corporate' }
  ];
  const GROUP_LABEL = { public: 'Public', private: 'Private', 'small-finance': 'Small Finance', corporate: 'Corporate', foreign: 'Foreign', 'post-office': 'Post Office' };

  const AMOUNTS = [50000, 100000, 500000, 1000000];
  const TENURES = [
    { key: '6m', label: '6 Months', years: 0.5 },
    { key: '1y', label: '1 Yr', years: 1 },
    { key: '2y', label: '2 Yr', years: 2 },
    { key: '3y', label: '3 Yr', years: 3 },
    { key: '5y', label: '5 Yr', years: 5 }
  ];

  let tab = 'fd';
  let group = 'all';
  let amount = 100000;
  let tenure = '3y';
  let specialDays = null;

  const data = () => window.FHBankRates || { banks: [], updatedOn: '', note: '' };
  const banks = () => data().banks || [];
  const tenureObj = () => TENURES.filter((t) => t.key === tenure)[0] || TENURES[3];
  const tenureYears = () => tenureObj().years;

  function rateFor(b, key) {
    const f = b.fd || {};
    return Number(f[key]) || 0;
  }

  function specialsOf(b) {
    return (b.special || []).filter((s) => s && s.days && s.rate);
  }

  function allSpecialDays() {
    const map = {};
    banks().forEach((b) => specialsOf(b).forEach((s) => {
      map[s.days] = map[s.days] || { days: s.days, best: 0, label: s.label || '' };
      if (s.rate > map[s.days].best) { map[s.days].best = s.rate; map[s.days].label = s.label || ''; }
    }));
    return Object.keys(map).map((k) => map[k]).sort((a, b) => a.days - b.days);
  }

  function maturity(rate, years) { return amount * Math.pow(1 + (rate || 0) / 100, years || 1); }

  function rows() {
    let list = banks().filter((b) => group === 'all' || b.group === group);
    if (tab === 'savings') {
      return list.map((b) => ({ ...b, rate: Number(b.savings) || 0 })).filter((b) => b.rate > 0).sort((a, b) => b.rate - a.rate);
    }
    if (specialDays) {
      return list.map((b) => {
        const sp = specialsOf(b).filter((s) => Number(s.days) === Number(specialDays))[0];
        return sp ? { ...b, rate: Number(sp.rate), sp } : null;
      }).filter(Boolean).sort((a, b) => b.rate - a.rate);
    }
    return list.map((b) => ({ ...b, rate: rateFor(b, tenure) })).filter((b) => b.rate > 0).sort((a, b) => b.rate - a.rate);
  }

  function bestSpecial(b) {
    const s = specialsOf(b).slice().sort((x, y) => y.rate - x.rate)[0];
    return s || null;
  }

  function card(b, i) {
    const isFd = tab === 'fd';
    const years = specialDays ? Number(specialDays) / 365 : tenureYears();
    const label = specialDays ? specialDays + ' Days' : tenureObj().label;
    const sp = !specialDays && isFd ? bestSpecial(b) : null;
    const better = sp && sp.rate > b.rate;
    const badge = i === 0 ? 'Best rate' : (b.group === 'corporate' ? (b.rating || 'Corporate') : (b.insured ? 'DICGC ₹5L' : ''));
    const spTag = specialDays ? `<span class="rate-badge warm">SPECIAL ${specialDays} DAYS</span>` : '';

    return `
      <div class="rate-card">
        <div class="rate-top">
          <div class="bank-logo">${esc((b.name || '').slice(0, 2).toUpperCase())}</div>
          <div style="min-width:0;flex:1;">
            <div class="rate-name">${esc(b.name)}</div>
            <div class="rate-sub">${esc(GROUP_LABEL[b.group] || 'Bank')} · ${esc(label)}</div>
          </div>
          ${spTag || (badge ? `<span class="rate-badge${i === 0 ? '' : ' soft'}">${esc(badge)}</span>` : '')}
        </div>

        <div class="rate-mid">
          <div class="rate-big">${b.rate}%<small>p.a.</small></div>
          ${isFd ? `<div class="rate-side">
            <div class="rate-side-lbl">Maturity value</div>
            <div class="rate-side-val">${money(maturity(b.rate, years))}</div>
            <div class="rate-side-note">for ${money(amount)} in ${esc(label.toLowerCase())}</div>
          </div>` : ''}
        </div>

        ${sp ? `<button type="button" class="rate-special" data-special="${esc(b.id)}">
          <span>${better ? 'Better' : 'Special'}: <strong>${sp.rate}%</strong> @ ${esc(sp.label || sp.days + ' days')}</span>
          <span>›</span>
        </button>` : ''}

        ${specialDays ? `<div class="rate-offer">Only for ${specialDays} days · Limited period offer ›</div>` : ''}

        <div class="rate-bottom">
          <div class="rate-min">
            ${isFd && b.minDeposit ? 'Min ' + money(b.minDeposit) : ''}
            ${b.seniorExtra ? ' · Senior +' + b.seniorExtra + '%' : ''}
          </div>
          <button class="apply ${b.partner ? '' : 'ghost'}" data-apply="${esc(b.id)}">${b.partner ? 'Apply' : 'Visit bank'}</button>
        </div>
      </div>`;
  }

  function compactCard(b) {
    const isFd = tab === 'fd';
    const years = specialDays ? Number(specialDays) / 365 : tenureYears();
    const label = specialDays ? specialDays + ' Days' : tenureObj().label;
    const badge = b.group === 'corporate' ? (b.rating || 'Corporate') : (b.insured ? 'DICGC \u20b95L' : '');

    return `
      <div class="rate-card compact">
        <div class="rate-top">
          <div class="bank-logo">${esc((b.name || '').slice(0, 2).toUpperCase())}</div>
          <div style="min-width:0;flex:1;">
            <div class="rate-name">${esc(b.name)}</div>
            <div class="rate-sub">${esc(GROUP_LABEL[b.group] || 'Bank')} \u00b7 ${esc(label)}</div>
          </div>
          ${badge ? `<span class="rate-badge soft">${esc(badge)}</span>` : ''}
        </div>

        <div class="rate-mid">
          <div class="rate-big">${b.rate}%<small>p.a.</small></div>
          ${isFd ? `<div class="rate-side">
            <div class="rate-side-lbl">Maturity value</div>
            <div class="rate-side-val">${money(maturity(b.rate, years))}</div>
            <div class="rate-side-note">for ${money(amount)} in ${esc(label.toLowerCase())}</div>
          </div>` : ''}
        </div>

        <div class="rate-bottom">
          <div class="rate-min">
            ${isFd && b.minDeposit ? 'Min ' + money(b.minDeposit) : ''}
            ${b.seniorExtra ? ' \u00b7 Senior +' + b.seniorExtra + '%' : ''}
          </div>
          <button class="apply ${b.partner ? '' : 'ghost'}" data-apply="${esc(b.id)}">${b.partner ? 'Apply' : 'Visit bank'}</button>
        </div>
      </div>`;
  }

  function render(container, opts) {
    const o = opts || {};
    const list = rows();
    const top = list.slice(0, 3);
    const rest = list.slice(3);
    const days = allSpecialDays();
    const availableTenures = TENURES.filter((t) => banks().some((b) => Number((b.fd || {})[t.key]) > 0));

    container.innerHTML = `
      <div class="page-head">
        <button type="button" id="rbBack" class="back-btn" aria-label="Back"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg></button>
        <h1 class="page-title">Best Rates</h1>
        <p class="page-sub">Compare FD and savings rates from ${banks().length} banks</p>
      </div>

      <div class="seg">
        <button class="seg-btn ${tab === 'fd' ? 'on' : ''}" data-tab="fd">FD</button>
        <button class="seg-btn ${tab === 'savings' ? 'on' : ''}" data-tab="savings">Savings</button>
      </div>

      ${tab === 'fd' ? `
        <div class="amt-card">
          <div class="amt-top">
            <div>
              <div class="amt-lbl">AMOUNT</div>
              <div class="amt-val">₹ ${Number(amount).toLocaleString('en-IN')}</div>
            </div>
            <button class="amt-edit" id="rbEdit" aria-label="Edit amount">✎</button>
          </div>
          <div class="chips-row">
            ${AMOUNTS.map((a) => `<button class="chip-btn ${a === amount ? 'on' : ''}" data-amt="${a}">${a >= 100000 ? 'Rs ' + (a / 100000) + 'L' : 'Rs ' + (a / 1000) + 'k'}</button>`).join('')}
          </div>
        </div>

        <div class="sec-lbl">TENURE</div>
        <div class="chips-row wrap">
          ${availableTenures.map((t) => `<button class="chip-btn ${!specialDays && tenure === t.key ? 'on' : ''}" data-ten="${t.key}">${t.label}</button>`).join('')}

        </div>

        ${days.length ? `
          <div class="sp-strip">
            <div class="sp-head"><span>🔥 SPECIAL FD · HIGHER RATES</span><span>${specialDays ? 'tap again to clear' : 'tap to filter'}</span></div>
            <div class="sp-chips">
              ${days.slice(0, 4).map((d) => `<button class="sp-chip ${Number(specialDays) === Number(d.days) ? 'on' : ''}" data-days="${d.days}">
                <span>${d.days} Days</span><strong>${d.best}%</strong>
              </button>`).join('')}
            </div>
          </div>` : ''}
      ` : ''}

      <div class="chips-row wrap" style="margin-top:10px;">
        ${GROUPS.map((g) => `<button class="chip-btn ${group === g.id ? 'on' : ''}" data-group="${g.id}">${g.label}</button>`).join('')}
      </div>

      <div class="sec-lbl">BEST FOR YOU</div>
      ${top.map(card).join('') || '<div class="tools-card"><div class="empty-state"><div class="empty-title">No rates yet</div></div></div>'}

      ${rest.length ? `<div class="sec-lbl">MORE OPTIONS</div>
        ${rest.map((b) => compactCard(b)).join('')}` : ''}

      <p class="rate-note" style="text-align:center;padding:10px 0;">
        ${esc(data().note || 'Ranked by rate only. HISU may earn a commission on some links.')}
        ${data().updatedOn ? '<br/>Rates checked ' + esc(data().updatedOn) : ''}
      </p>
    `;

    const rerender = () => render(container, opts);
    const rbBackBtn = container.querySelector('#rbBack');
    if (rbBackBtn && typeof o.onBack === 'function') rbBackBtn.addEventListener('click', o.onBack);

    container.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.tab; specialDays = null; rerender(); }));
    container.querySelectorAll('[data-group]').forEach((b) => b.addEventListener('click', () => { group = b.dataset.group; rerender(); }));
    container.querySelectorAll('[data-amt]').forEach((b) => b.addEventListener('click', () => { amount = Number(b.dataset.amt); rerender(); }));
    container.querySelectorAll('[data-ten]').forEach((b) => b.addEventListener('click', () => {
      if (b.dataset.ten === 'special') { specialDays = specialDays || (days[0] && days[0].days); }
      else { tenure = b.dataset.ten; specialDays = null; }
      rerender();
    }));
    container.querySelectorAll('[data-days]').forEach((b) => b.addEventListener('click', () => {
      const d = Number(b.dataset.days);
      specialDays = (specialDays === d) ? null : d;
      rerender();
    }));

    const edit = container.querySelector('#rbEdit');
    if (edit) edit.addEventListener('click', async () => {
      const v = window.FHDialog ? await window.FHDialog.prompt('Amount (Rs)', String(amount)) : window.prompt('Amount (Rs)', String(amount));
      const n = Number(String(v || '').replace(/[^0-9]/g, ''));
      if (n > 0) { amount = n; rerender(); }
    });

    container.querySelectorAll('[data-special]').forEach((b) => b.addEventListener('click', () => {
      const bank = banks().filter((x) => x.id === b.dataset.special)[0];
      const sp = bank && bestSpecial(bank);
      if (sp) { specialDays = Number(sp.days); rerender(); }
    }));

    container.querySelectorAll('[data-apply]').forEach((b) => b.addEventListener('click', () => {
      const bank = banks().filter((x) => x.id === b.dataset.apply)[0];
      if (bank && bank.url) { if (window.FHDialog) window.FHDialog.openLink(bank.url); else window.open(bank.url, '_blank', 'noopener'); return; }
      if (o.onNotify) o.onNotify(bank && bank.partner ? 'Partner link coming soon' : 'Bank website coming soon');
    }));
  }

  return { render };
})();
