/* js/ui/ui-tools-tab.js — Tools tab (makeover) */
window.FHUIToolsTab = (() => {
  const CAT_ORDER = ['Savings', 'Investment', 'Tax', 'Loans', 'Loan', 'Retirement', 'Planning', 'Salary'];
  const CAT_LABEL = { Loan: 'Loans', Loans: 'Loans' };

  let chip = 'All';
  let query = '';

  const POPULAR = ['fd', 'sip', 'income-tax', 'loan-emi', 'ppf', 'rd'];

  function tools() { return window.FHRegistry || []; }

  function cats() {
    const all = tools();
    const seen = [];
    CAT_ORDER.forEach((c) => {
      const list = all.filter((t) => t.category === c);
      if (!list.length) return;
      const label = CAT_LABEL[c] || c;
      if (seen.indexOf(label) === -1) seen.push(label);
    });
    return ['All'].concat(seen);
  }

  function catMatch(t, label) {
    if (label === 'All') return true;
    const c = CAT_LABEL[t.category] || t.category || '';
    return c === label;
  }

  function filtered() {
    const q = query.trim().toLowerCase();
    return tools().filter((t) => {
      if (!catMatch(t, chip)) return false;
      if (!q) return true;
      const hay = [t.name, t.shortLabel, t.category, (t.keywords || []).join(' ')].join(' ').toLowerCase();
      return hay.indexOf(q) >= 0;
    });
  }

  function bigCard(t, highlight, note) {
    return `
      <button type="button" class="tt-big" data-tool="${t.id}">
        <span class="tt-big-ic">${t.iconSVG || ''}</span>
        <span class="tt-big-title">${t.name}</span>
        <span class="tt-big-sub">${t.subtitle || ''}</span>
        <span class="tt-big-val">${highlight}</span>
        <span class="tt-big-note">${note}</span>
        <span class="tt-big-btn">Calculate <span>→</span></span>
      </button>`;
  }

  function row(t) {
    return `
      <button type="button" class="tt-row" data-tool="${t.id}">
        <span class="tt-row-ic">${t.iconSVG || ''}</span>
        <span class="tt-row-main">
          <span class="tt-row-title">${t.name}</span>
          <span class="tt-row-sub">${t.subtitle || ''}</span>
        </span>
        <span class="tt-row-btn">Calculate ›</span>
      </button>`;
  }

  function render(container, opts) {
    const o = opts || {};
    const list = filtered();
    const showPopular = !query.trim() && chip === 'All';
    const popular = showPopular
      ? POPULAR.map((id) => tools().filter((t) => t.id === id)[0]).filter(Boolean).slice(0, 2)
      : [];
    const rest = popular.length
      ? list.filter((t) => popular.map((p) => p.id).indexOf(t.id) === -1)
      : list;

    container.innerHTML = `
      <div class="tt-head">
        <button type="button" class="tt-back" id="ttBack" aria-label="Back">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>
        </button>
        <div>
          <h1 class="tt-title">Tools</h1>
          <p class="tt-sub">What do you want to calculate today?</p>
        </div>
      </div>

      <div class="tt-search">
        <svg class="tt-search-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
        <input id="ttSearch" class="tt-search-input" type="search" placeholder="Search FD, SIP, Tax..." value="${query.replace(/"/g, '&quot;')}" />
      </div>

      <div class="tt-chips">
        ${cats().map((c) => `<button type="button" class="tt-chip ${c === chip ? 'on' : ''}" data-chip="${c}">${c}</button>`).join('')}
      </div>

      <button type="button" class="tt-compare top" id="ttCompare">
        <span class="tt-compare-ic">⚖</span>
        <span class="tt-compare-main">
          <span class="tt-compare-title">Compare</span>
          <span class="tt-compare-sub">2-3 instruments side by side</span>
        </span>
        <span class="tt-compare-btn">Compare Now →</span>
      </button>

      ${showPopular ? `
        <div class="tt-sec-head"><span>Popular right now</span></div>
        <div class="tt-big-grid">
          ${popular[0] ? bigCard(popular[0], '7.75%', 'Highest FD rate*') : ''}
          ${popular[1] ? bigCard(popular[1], '₹1 Cr', 'in 15 yrs @ 12%*') : ''}
        </div>` : ''}

      <div class="tt-list">
        ${rest.map(row).join('') || '<div class="empty-state"><div class="empty-title">Nothing found</div><div class="empty-text">Try a shorter word.</div></div>'}
      </div>

      <p class="tt-note">* Indicative. Check current rates before investing.</p>
    `;

    const backBtn = container.querySelector('#ttBack');
    if (backBtn && typeof o.onBack === 'function') backBtn.addEventListener('click', o.onBack);

    const bindTools = (root) => {
      root.querySelectorAll('[data-tool]').forEach((b) => b.addEventListener('click', () => {
        if (o.onOpenTool) o.onOpenTool(b.dataset.tool);
      }));
    };
    bindTools(container);

    container.querySelectorAll('[data-chip]').forEach((b) => b.addEventListener('click', () => {
      chip = b.dataset.chip;
      render(container, opts);
    }));

    const s = container.querySelector('#ttSearch');
    if (s) {
      let timer = null;
      s.addEventListener('input', () => {
        query = s.value;
        clearTimeout(timer);
        timer = setTimeout(() => {
          const listEl = container.querySelector('.tt-list');
          if (!listEl) { render(container, opts); return; }
          const q = query.trim().toLowerCase();
          const rows = tools().filter((t) => {
            if (!catMatch(t, chip)) return false;
            if (!q) return true;
            const hay = [t.name, t.shortLabel, t.category, (t.keywords || []).join(' ')].join(' ').toLowerCase();
            return hay.indexOf(q) >= 0;
          });
          listEl.innerHTML = rows.map(row).join('') || '<div class="empty-state"><div class="empty-title">Nothing found</div><div class="empty-text">Try a shorter word.</div></div>';
          bindTools(listEl);
        }, 120);
      });
    }

    const cmp = container.querySelector('#ttCompare');
    if (cmp) cmp.addEventListener('click', () => { if (o.onOpenCompare) o.onOpenCompare(); });
  }

  return { render };
})();
