/* js/ui-money.js — My Money dashboard + sub pages */
window.FHUIMoney = (() => {
  const PLAN_TOOLS = ['goal-planner', 'emergency-fund', 'retirement', 'child-education', 'sip-inflation'];
  const SPLIT_COLORS = ['#0f766e', '#2563eb', '#7c3aed', '#b45309', '#e11d48', '#0891b2', '#65a30d', '#9333ea'];
  const BACK = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`;

  const money = (v) => window.FHFormat.money(v);

  function fmtDate(d) {
    const s = String(d == null ? '' : d);
    const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) {
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return Number(m[3]) + ' ' + months[Number(m[2]) - 1] + ' ' + m[1];
    }
    const dt = new Date(s);
    if (!isNaN(dt.getTime())) {
      return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    }
    return s;
  }

  function savingsRate(profile) {
    const income = Number(profile.income) || 0;
    const expense = Number(profile.expense) || 0;
    if (income <= 0) return null;
    return Math.max(-100, Math.min(100, ((income - expense) / income) * 100));
  }

  function forYou(ctx) {
    const ids = [];
    const hasHoldings = ctx.count > 0;
    const hasNumbers = Number(ctx.profile.income) > 0;
    const hasPlans = ctx.planCount > 0;
    if (!hasHoldings && !hasNumbers) ids.push('fd', 'sip', 'emergency-fund');
    else {
      if (hasHoldings) ids.push('ppf', 'prepayment-savings');
      if (hasNumbers) ids.push('emergency-fund', 'loan-eligibility');
      if (hasPlans) ids.push('goal-planner', 'sip-inflation');
      if (!hasNumbers) ids.push('income-tax');
    }
    const seen = new Set();
    return ids.filter((id) => (seen.has(id) ? false : (seen.add(id), true))).slice(0, 3);
  }

  function holdingCard(r, inst, opts) {
    return `
      <div class="inst-card">
        <div class="inst-top">
          <div>
            <div class="inst-title">${r.label}</div>
            <div class="inst-sub">${r.type.label}${r.manual ? ' · manual value' : ' · ' + r.rate + '%'}${r.matured ? ' · matured' : ''}</div>
          </div>
          <div class="inst-actions">
            <button type="button" class="inst-btn" data-edit-holding="${inst.id}">Edit</button>
            <button type="button" class="inst-del" data-del-holding="${inst.id}" aria-label="Delete">✕</button>
          </div>
        </div>
        <div class="inst-value">${money(r.currentValue)}</div>
        <div class="inst-line">${r.market
          ? r.qty + ' × ' + money(r.currentPrice) + ' · avg ' + money(r.avgPrice)
          : 'Invested ' + money(r.invested) + ' · ' + (r.manual ? 'Gain ' : 'Interest ') + money(r.manual ? r.gain : r.interest)}</div>
        ${r.manual ? '' : `<div class="inst-progress"><span style="width:${r.progress.toFixed(1)}%"></span></div>`}
        <div class="inst-foot">${r.market
          ? 'Gain ' + money(r.gain) + (r.invested > 0 ? ' (' + ((r.gain / r.invested) * 100).toFixed(1) + '%)' : '') + (r.priceAsOf ? ' · price as of ' + r.priceAsOf : '')
          : (r.manual
            ? 'Manual value · you update this'
            : (r.matured ? 'Matured on ' + fmtDate(r.maturityDate) : 'Matures ' + fmtDate(r.maturityDate) + ' · ' + r.daysLeft + ' days left'))}</div>
      </div>
    `;
  }

  /* ---------------- dashboard ---------------- */
  const ICONS_HOME = {
    holdings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="3"/><path d="M8 7V5a4 4 0 018 0v2"/></svg>',
    budget: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/></svg>',
    goals: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/></svg>',
    loans: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10h18"/><path d="M5 10V7l7-4 7 4v3"/><path d="M6 10v10h12V10"/></svg>',
    networth: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18M6 7h9a3 3 0 010 6H6"/></svg>',
    reminders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 1 0-12 0c0 6-2 7-2 7h16s-2-1-2-7"/><path d="M10.3 20a2 2 0 0 0 3.4 0"/></svg>'
  };

  const CAT_COLOR = {
    Savings: ['#0f766e', '#e6f4f1'],
    Investment: ['#4f46e5', '#eef0fd'],
    Tax: ['#be123c', '#fdeef2'],
    Planning: ['#2563eb', '#eef3fa'],
    Salary: ['#7c3aed', '#f3f0fb'],
    Loan: ['#b45309', '#fdf3e6'],
    Retirement: ['#6d28d9', '#f0eefb']
  };

  function learnTotal() {
    return ((window.FHLearnContent || { articles: [] }).articles || []).length || 60;
  }
  function learnDone() {
    try {
      const map = window.FHStore.readMap ? window.FHStore.readMap() : {};
      return Object.keys(map).length;
    } catch (e) { return 0; }
  }
  function learnPct() {
    const t = learnTotal();
    return t ? Math.round((learnDone() / t) * 100) : 0;
  }

  const QUICK_IDS = ['fd', 'sip', 'ppf', 'loan-emi', 'income-tax', 'retirement', 'emergency-fund', 'goal-planner'];

  function ring(pct) {
    const r = 30;
    const c = 2 * Math.PI * r;
    const off = c * (1 - Math.max(0, Math.min(100, pct)) / 100);
    return `
      <div class="hero-ring">
        <svg width="74" height="74" viewBox="0 0 74 74">
          <circle class="track" cx="37" cy="37" r="${r}"></circle>
          <circle class="fill" cx="37" cy="37" r="${r}" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}"></circle>
        </svg>
        <span class="hero-ring-label">${Math.round(pct)}%</span>
      </div>
    `;
  }

  function nwChange(value) {
    try {
      const KEY = 'fh_nw_snap';
      let map = {};
      try { map = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { map = {}; }
      const d = new Date();
      const ym = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
      map[ym] = Math.round(value);
      const keys = Object.keys(map).sort();
      if (keys.length > 12) delete map[keys[0]];
      localStorage.setItem(KEY, JSON.stringify(map));
      const prev = Object.keys(map).sort().filter((k) => k < ym).pop();
      if (!prev || !map[prev]) return null;
      return ((value - map[prev]) / map[prev]) * 100;
    } catch (e) { return null; }
  }

  function profileName() {
    try {
      const p = window.FHStore.profile();
      return (p && p.name ? String(p.name).trim() : '');
    } catch (e) { return ''; }
  }

  function bestFdRate() {
    const banks = (window.FHBankRates || {}).banks || [];
    let best = 0;
    banks.forEach((b) => {
      const fd = b.fd || {};
      Object.keys(fd).forEach((k) => { const v = Number(fd[k]) || 0; if (v > best) best = v; });
    });
    return best;
  }

  function render(container, opts) {
    const o = opts || {};
    const tools = window.FHRegistry || [];
    const holdings = window.FHStore.instruments();
    const liabilities = window.FHStore.liabilities();
    const nw = window.FHNetWorth.compute(holdings, liabilities);
    const sum = window.FHInstruments.summary(holdings);
    const budget = window.FHBudget.totals();
    const hidden = window.FHStore.moneyHidden();
    const mask = (v) => (hidden ? '••••••' : money(v));
    const chg = nwChange(nw.netWorth);

    const quickIds = ['fd', 'sip', 'ppf', 'loan-emi'];
    const quick = quickIds.map((id) => tools.find((x) => x.id === id)).filter(Boolean);

    const rate = bestFdRate();

    container.innerHTML = `
      <div class="hm-band">
        <div class="hm-hello">Namaste${profileName() ? ', ' + profileName() : ''} 🙏</div>
        <div class="hm-title">Aapka paisa, ek nazar me.</div>
        <div class="hm-sub">Aaj ka hisaab dekhiye — sab kuch ek jagah</div>
      </div>

      <div class="hm-nw" id="hmNw" role="button">
        <div class="hm-nw-top">
          <div>
            <div class="hm-nw-label">NET WORTH</div>
            <div class="hm-nw-value">${mask(nw.netWorth)}</div>
          </div>
          <div class="hm-nw-chips">
            <button type="button" class="hm-eye" id="heroEye" aria-label="Hide or show amounts">
              ${hidden
                ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 3l18 18"/><path d="M10.6 6.2A9.9 9.9 0 0 1 12 6c5 0 9 4.5 9 6 0 .6-.6 1.7-1.7 2.8"/><path d="M6.2 8.3C4.3 9.6 3 11.2 3 12c0 1.5 4 6 9 6 1 0 2-.2 2.9-.5"/></svg>'
                : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="2.6"/></svg>'}
            </button>
            ${chg === null ? '' : `<span class="hm-chip">${chg >= 0 ? '↑' : '↓'} ${Math.abs(chg).toFixed(1)}% is mahine</span>`}
            <span class="hm-nw-arrow">›</span>
          </div>
        </div>

        <div class="hm-nw-grid">
          <div>
            <div class="hm-cell-lbl">Total Gain</div>
            <div class="hm-cell-val">${mask(sum.gain || 0)}</div>
            <div class="hm-cell-note">Gain on holdings</div>
            <div class="hm-cell-note"><span class="hm-dot"></span>Investments + Savings</div>
          </div>
          <div>
            <div class="hm-cell-lbl">Monthly Expenses</div>
            <div class="hm-cell-val">${mask(budget.expense || 0)}</div>
            <div class="hm-cell-note">Is mahine ka kharch</div>
          </div>
        </div>
      </div>

      ${(function () {
        const terms = window.FHGlossary || [];
        if (!terms.length) return '';
        // ek din me ek hi shabd — date se tay
        const now = new Date();
        const todayKey = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
        // aaj dekha ja chuka hai to card nahi dikhega (kal wapas aayega)
        try { if (localStorage.getItem('fh_word_seen') === todayKey) return ''; } catch (e) {}
        const dayNo = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 86400000) + now.getFullYear() * 366;
        const word = terms[dayNo % terms.length];
        if (!word) return '';
        return `<button type="button" class="hm-word" id="hmWord" data-day="${todayKey}">
          <div class="hm-word-head">
            <span class="hm-word-kicker">AAJ KA SHABD</span>
            <span class="hm-word-ic">📖</span>
          </div>
          <div class="hm-word-term">${word.term}</div>
          <div class="hm-word-text">${word.text}</div>
          <div class="hm-word-more">Shabd Kosh Dekho ›</div>
        </button>`;
      })()}

      ${rate ? `
      <div class="hm-banner" id="hmRates">
        <div class="hm-banner-label">BEST RATES</div>
        <div class="hm-banner-title">${rate}% p.a. tak kamao</div>
        <div class="hm-banner-sub">Aaj ke top FD aur savings rates</div>
        <button type="button" class="hm-banner-btn" id="hmRatesBtn">View Rates →</button>
        <svg class="hm-banner-art" viewBox="0 0 150 104" fill="none">
          <defs>
            <linearGradient id="hmBar" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="#ffffff" stop-opacity=".92"/>
              <stop offset="1" stop-color="#ffffff" stop-opacity=".28"/>
            </linearGradient>
            <linearGradient id="hmLine" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stop-color="#ffd2a8"/>
              <stop offset="1" stop-color="#ff9a4d"/>
            </linearGradient>
          </defs>
          <circle cx="96" cy="46" r="44" fill="#ffffff" fill-opacity=".07"/>
          <circle cx="96" cy="46" r="30" fill="#ffffff" fill-opacity=".06"/>
          <rect x="16" y="66" width="15" height="26" rx="4" fill="url(#hmBar)" fill-opacity=".55"/>
          <rect x="38" y="54" width="15" height="38" rx="4" fill="url(#hmBar)" fill-opacity=".72"/>
          <rect x="60" y="42" width="15" height="50" rx="4" fill="url(#hmBar)" fill-opacity=".86"/>
          <rect x="82" y="28" width="15" height="64" rx="4" fill="url(#hmBar)"/>
          <path d="M14 62 C34 58, 44 44, 62 40 C78 36, 88 24, 108 14" stroke="url(#hmLine)" stroke-width="2.8" stroke-linecap="round"/>
          <path d="M108 14 L97 15 L105 24 Z" fill="#ff9a4d"/>
          <circle cx="122" cy="72" r="13" fill="#ffffff" fill-opacity=".16"/>
          <circle cx="122" cy="72" r="13" stroke="#ffffff" stroke-opacity=".55" stroke-width="1.6"/>
          <path d="M117.5 66.5h9M117.5 70h9M117.5 66.5c3.6 0 4.8 1.4 4.8 3.5s-1.2 3.5-4.8 3.5l6 6.5" stroke="#ffffff" stroke-opacity=".9" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </div>` : ''}

      <div class="hm-section">
        <div class="hm-sec-head">
          <span class="hm-sec-title">Tools</span>
          <button type="button" class="hm-sec-link" id="hmAllTools">See all ›</button>
        </div>
        <div class="hm-tools">
          ${quick.map((x) => `
            <button type="button" class="hm-tool" data-tool="${x.id}">
              <span class="hm-tool-ic">${x.iconSVG || ''}</span>
              <span class="hm-tool-name">${x.shortLabel || x.name}</span>
              <span class="hm-tool-sub">${x.subtitle || ''}</span>
            </button>`).join('')}
        </div>
      </div>

      <div class="hm-section">
        <div class="hm-pair">
          <button type="button" class="hm-card" id="hmLearn">
            <span class="hm-card-ic">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h7v14H4zM13 5h7v14h-7z"/></svg>
            </span>
            <span class="hm-card-main">
              <span class="hm-card-title">Seekho</span>
              <span class="hm-card-sub">${learnDone()} of ${learnTotal()} lessons</span>
            </span>
            <span class="hm-card-arrow">›</span>
          </button>
          <button type="button" class="hm-card" id="hmQuiz">
            <span class="hm-card-ic">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11.5 11.5 14 15 9.5"/><circle cx="12" cy="12" r="9"/></svg>
            </span>
            <span class="hm-card-main">
              <span class="hm-card-title">Quiz</span>
              <span class="hm-card-sub">Khud ko test karo</span>
            </span>
            <span class="hm-card-arrow">›</span>
          </button>
        </div>

        <div class="hm-pair">
          <button type="button" class="hm-card" id="hmCompare">
            <span class="hm-card-ic">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v16M5 8h14M5 8l-2 6h4zM19 8l-2 6h4z"/></svg>
            </span>
            <span class="hm-card-main">
              <span class="hm-card-title">Compare</span>
              <span class="hm-card-sub">2-3 options</span>
            </span>
            <span class="hm-card-arrow">›</span>
          </button>
          <button type="button" class="hm-card" id="hmGovRates">
            <span class="hm-card-ic">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10 12 4l9 6"/><path d="M5 10v9h14v-9"/><path d="M9 19v-5h6v5"/></svg>
            </span>
            <span class="hm-card-main">
              <span class="hm-card-title">Govt Rates</span>
              <span class="hm-card-sub">PPF, SSY, NSC</span>
            </span>
            <span class="hm-card-arrow">›</span>
          </button>
        </div>

        <div class="hm-pair">
          <button type="button" class="hm-card" id="hmBills">
            <span class="hm-card-ic">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></svg>
            </span>
            <span class="hm-card-main">
              <span class="hm-card-title">Bills</span>
              <span class="hm-card-sub">Bill bharo, track karo</span>
            </span>
            <span class="hm-card-arrow">›</span>
          </button>
          <button type="button" class="hm-card" id="hmTaxDates">
            <span class="hm-card-ic">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/></svg>
            </span>
            <span class="hm-card-main">
              <span class="hm-card-title">Tax Dates</span>
              <span class="hm-card-sub">Deadlines yaad rakho</span>
            </span>
            <span class="hm-card-arrow">›</span>
          </button>
        </div>

        <div class="hm-card hm-card-wide" id="hmBestRates" role="button">
          <span class="hm-card-ic">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 20V10M10 20V4M15 20v-7M20 20V8"/></svg>
          </span>
          <span class="hm-card-main">
            <span class="hm-card-title">Best Rates</span>
            <span class="hm-card-sub">FD aur savings compare karo</span>
          </span>
          <span class="hm-card-cta">Explore ›</span>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-tool]').forEach((el) => {
      el.addEventListener('click', () => o.onOpenTool && o.onOpenTool(el.dataset.tool));
    });

    const eye = container.querySelector('#heroEye');
    if (eye) eye.addEventListener('click', (e) => {
      e.stopPropagation();
      window.FHStore.setMoneyHidden(!window.FHStore.moneyHidden());
      render(container, opts);
    });

    const nwCard = container.querySelector('#hmNw');
    if (nwCard) nwCard.addEventListener('click', () => { if (o.onOpenNetWorth) o.onOpenNetWorth(); });

    const allTools = container.querySelector('#hmAllTools');
    if (allTools) allTools.addEventListener('click', () => { if (o.onOpenTools) o.onOpenTools(); });

    const ratesBtn = container.querySelector('#hmRatesBtn');
    if (ratesBtn) ratesBtn.addEventListener('click', (e) => { e.stopPropagation(); if (o.onOpenRates) o.onOpenRates(); });
    const ratesCard = container.querySelector('#hmRates');
    if (ratesCard) ratesCard.addEventListener('click', () => { if (o.onOpenRates) o.onOpenRates(); });

    const learnBtn = container.querySelector('#hmLearn');
    if (learnBtn) learnBtn.addEventListener('click', () => { if (o.onOpenLearn) o.onOpenLearn(); });
    const quizBtn = container.querySelector('#hmQuiz');
    if (quizBtn) quizBtn.addEventListener('click', () => { if (o.onOpenQuiz) o.onOpenQuiz(); });
    const cmpBtn = container.querySelector('#hmCompare');
    if (cmpBtn) cmpBtn.addEventListener('click', () => { if (o.onOpenCompare) o.onOpenCompare(); });
    const govBtn = container.querySelector('#hmGovRates');
    if (govBtn) govBtn.addEventListener('click', () => { if (o.onOpenGovRates) o.onOpenGovRates(); });
    const billsBtn = container.querySelector('#hmBills');
    if (billsBtn) billsBtn.addEventListener('click', () => { if (o.onOpenBills) o.onOpenBills(); });
    const taxBtn = container.querySelector('#hmTaxDates');
    if (taxBtn) taxBtn.addEventListener('click', () => { if (o.onOpenTaxDates) o.onOpenTaxDates(); });
    const bestBtn = container.querySelector('#hmBestRates');
    if (bestBtn) bestBtn.addEventListener('click', () => { if (o.onOpenRates) o.onOpenRates(); });

    const wordBtn = container.querySelector('#hmWord');
    if (wordBtn) wordBtn.addEventListener('click', () => {
      try { localStorage.setItem('fh_word_seen', wordBtn.dataset.day || ''); } catch (e) {}
      if (o.onOpenGlossary) o.onOpenGlossary();
    });

    const insList = window.FHInsights ? window.FHInsights.top(2) : [];
    container.querySelectorAll('[data-insight]').forEach((b) => {
      b.addEventListener('click', () => {
        const x = insList[Number(b.dataset.insight)];
        if (!x || !x.action) return;
        const a = x.action;
        if (a.type === 'tool' && a.id) return o.onOpenTool && o.onOpenTool(a.id);
        if (a.type === 'bankRates') return o.onOpenRates && o.onOpenRates();
        if (a.type === 'page') {
          const pg = a.page;
          if (pg === 'holdings' && o.onOpenNetWorth) return o.onOpenNetWorth();
          if (pg === 'numbers' || pg === 'numbers-form') return o.onOpenNumbers && o.onOpenNumbers();
          if (pg === 'goals' && o.onOpenGoals) return o.onOpenGoals();
          if (pg === 'loans' && o.onOpenLoans) return o.onOpenLoans();
        }
        if (a.type === 'category' && o.onOpenLearn) return o.onOpenLearn();
      });
    });
  }

  function holdings(container, opts) {
    const list = window.FHStore.instruments();
    const sum = window.FHInstruments.summary(list);
    const usage = window.FHGoals.allocationUsage(window.FHStore.goals());

    const cards = sum.rows
      .map((r, i) => ({ r, inst: list[i] }))
      .sort((a, b) => (b.r.manual ? 1 : 0) - (a.r.manual ? 1 : 0) || a.r.daysLeft - b.r.daysLeft)
      .map(({ r, inst }) => {
        const goals = window.FHStore.goals().filter((g) => (g.links || []).some((l) => l.holdingId === inst.id));
        const names = goals.map((g) => {
          const link = (g.links || []).filter((l) => l.holdingId === inst.id)[0];
          return g.name + ' (' + (Number(link.pct) || 0) + '%)';
        });
        const card = holdingCard(r, inst, opts);
        const tag = names.length
          ? `<div class="alloc-tag">Linked to: ${names.join(' · ')}</div>`
          : `<div class="alloc-tag muted">Not linked to any goal</div>`;
        return card.replace('</div>', tag + '</div>');
      })
      .join('');

    container.innerHTML = `
      <div class="calc-card">
        <div class="calc-header">
          <div class="calc-title-group">
            <button type="button" id="holdBack" class="back-btn" aria-label="Back">${BACK}</button>
            <h2 class="calc-title">Holdings</h2>
          </div>
        </div>

        <button type="button" id="addHolding" class="secondary-btn full-width" style="margin-bottom:8px;">Add holding</button>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px;">
          <button type="button" id="importCsv" class="secondary-btn">Import CSV</button>
          <button type="button" id="updateNav" class="secondary-btn">Update MF NAV</button>
        </div>
        <input id="csvFile" type="file" accept=".csv,text/csv" style="display:none;" />

        ${list.length ? `
          <div class="pf-hero">
            <div class="pf-label">Portfolio value</div>
            <div class="pf-value">${money(sum.currentValue)}</div>
            <div class="pf-row">Invested ${money(sum.invested)} · ${sum.gain >= 0 ? '+' : ''}${money(sum.gain)}${sum.invested > 0 ? ' (' + ((sum.gain / sum.invested) * 100).toFixed(1) + '%)' : ''}</div>
            <div class="pf-alloc">
              ${(() => {
                const by = {};
                sum.rows.forEach((r) => { by[r.type.label] = (by[r.type.label] || 0) + r.currentValue; });
                const total = sum.currentValue || 1;
                const cols = ['#0f766e', '#4f46e5', '#b45309', '#7c3aed', '#be123c', '#0891b2', '#65a30d'];
                return Object.keys(by).map((k, i) => `<span style="width:${(by[k] / total * 100).toFixed(1)}%;background:${cols[i % cols.length]}"></span>`).join('');
              })()}
            </div>
            <div class="pf-legend">
              ${(() => {
                const by = {};
                sum.rows.forEach((r) => { by[r.type.label] = (by[r.type.label] || 0) + r.currentValue; });
                const total = sum.currentValue || 1;
                return Object.keys(by).slice(0, 4).map((k) => `<span>${k} ${Math.round(by[k] / total * 100)}%</span>`).join('');
              })()}
            </div>
          </div>
        ` : ''}

        ${list.length ? `
          <div class="money-sub" style="margin-bottom:12px;">${money(sum.currentValue)} across ${list.length} holding${list.length === 1 ? '' : 's'} · invested ${money(sum.invested)}</div>
          ${cards}
        ` : `
          <div class="empty-state">
            <div class="empty-title">No holdings yet</div>
            <div class="empty-text">Add an FD, RD, PPF — or a property or gold you own.</div>
          </div>
        `}

        <div class="rate-note">The % next to each holding shows how much of it is already linked to goals.</div>
      </div>
    `;

    container.querySelector('#holdBack').addEventListener('click', opts.onBack);
    const add = container.querySelector('#addHolding');
    if (add) add.addEventListener('click', opts.onAddHolding);
    container.querySelectorAll('[data-edit-holding]').forEach((el) => {
      el.addEventListener('click', () => opts.onEditHolding(el.dataset.editHolding));
    });
    container.querySelectorAll('[data-del-holding]').forEach((el) => {
      el.addEventListener('click', () => {
        window.FHStore.deleteInstrument(el.dataset.delHolding);
        if (opts.onNotify) opts.onNotify('Holding deleted');
        holdings(container, opts);
      });
    });
  }

  /* ---------------- plans page ---------------- */
  function plans(container, opts) {
    const list = window.FHStore.plans();
    container.innerHTML = `
      <div class="calc-card">
        <div class="calc-header">
          <div class="calc-title-group">
            <button type="button" id="plansBack" class="back-btn" aria-label="Back">${BACK}</button>
            <h2 class="calc-title">My plans</h2>
          </div>
        </div>
        ${list.length ? list.map((p) => `
          <div class="plan-card">
            <div class="plan-top">
              <div>
                <div class="plan-title">${p.title}</div>
                <div class="plan-sub">Updated ${p.updatedOn || '—'}</div>
              </div>
              <button type="button" class="plan-del" data-del-plan="${p.id}" aria-label="Delete plan">✕</button>
            </div>
            <div class="plan-metric">${p.heroLabel || 'Result'}: <strong>${p.heroValue || '—'}</strong></div>
            <div class="plan-actions">
              <button type="button" class="secondary-btn plan-open" data-open-plan="${p.id}">Open</button>
            </div>
          </div>
        `).join('') : `
          <div class="empty-state">
            <div class="empty-title">No saved plans yet</div>
            <div class="empty-text">Open a planning tool and tap Save to Planner.</div>
          </div>
        `}
      </div>
    `;
    container.querySelector('#plansBack').addEventListener('click', opts.onBack);
    container.querySelectorAll('[data-del-plan]').forEach((el) => {
      el.addEventListener('click', () => {
        window.FHStore.deletePlan(el.dataset.delPlan);
        if (opts.onNotify) opts.onNotify('Plan deleted');
        plans(container, opts);
      });
    });
    container.querySelectorAll('[data-open-plan]').forEach((el) => {
      el.addEventListener('click', () => {
        const plan = window.FHStore.plans().find((p) => p.id === el.dataset.openPlan);
        if (plan && opts.onOpenPlan) opts.onOpenPlan(plan);
      });
    });
  }

  /* ---------------- saved reading page ---------------- */
  function reading(container, opts) {
    const articles = (window.FHLearnContent || { articles: [] }).articles;
    const read = window.FHStore.reading().map((id) => articles.filter((a) => a.id === id)[0]).filter(Boolean);

    // Smart Picks saved articles
    let picks = [];
    try {
      const ids = JSON.parse(localStorage.getItem('fh_saved_articles') || '[]') || [];
      const all = (window.FHPicks && window.FHPicks.items) || [];
      picks = ids.map((id) => all.filter((a) => a.id === id)[0]).filter(Boolean);
    } catch (e) {}

    container.innerHTML = `
      <div class="calc-card">
        <div class="calc-header">
          <div class="calc-title-group">
            <button type="button" id="readBack" class="back-btn" aria-label="Back">${BACK}</button>
            <h2 class="calc-title">Saved</h2>
          </div>
        </div>

        ${picks.length ? `
          <div class="home-section-head" style="margin-top:4px;">
            <span class="home-section-title">Saved articles</span>
            <span class="home-section-link">${picks.length}</span>
          </div>
          <div class="art-small-list">
            ${picks.map((a) => `
              <button type="button" class="art-small" data-pick="${a.id}">
                <div class="art-small-cover art-cover-emoji" style="background:linear-gradient(135deg, ${a.coverTint || '#2563eb'}22, ${a.coverTint || '#2563eb'}44);"><span>${a.coverEmoji || '📄'}</span></div>
                <div class="art-small-body">
                  <span class="art-tag sm">${a.tag || 'GUIDE'}</span>
                  <div class="art-small-title">${a.title}</div>
                  <div class="art-meta">${a.readMinutes || 4} min read</div>
                </div>
              </button>
            `).join('')}
          </div>
        ` : ''}

        ${read.length ? `
          <div class="home-section-head" style="margin-top:12px;">
            <span class="home-section-title">Read in Learn</span>
            <span class="home-section-link">${read.length}</span>
          </div>
          <div class="art-list">
            ${read.map((a) => `
              <button type="button" class="art-row" data-article="${a.id}">
                <span class="art-title">${a.title}</span>
                <span class="art-meta">${a.instrument}</span>
              </button>
            `).join('')}
          </div>
        ` : ''}

        ${!picks.length && !read.length ? `
          <div class="empty-state">
            <div class="empty-title">Nothing saved yet</div>
            <div class="empty-text">Open an article in Smart Picks and tap Save, or read a lesson in Learn.</div>
          </div>
        ` : ''}
      </div>
    `;

    container.querySelector('#readBack').addEventListener('click', opts.onBack);
    container.querySelectorAll('[data-article]').forEach((el) => {
      el.addEventListener('click', () => opts.onOpenArticle(el.dataset.article));
    });
    container.querySelectorAll('[data-pick]').forEach((el) => {
      el.addEventListener('click', () => { if (opts.onOpenPick) opts.onOpenPick(el.dataset.pick); });
    });
  }

  /* ---------------- data page ---------------- */
  function data(container, opts) {
    const { onBack, onNotify, onClearData } = opts;
    container.innerHTML = `
      <div class="calc-card">
        <div class="calc-header">
          <div class="calc-title-group">
            <button type="button" id="dataBack" class="back-btn" aria-label="Back">${BACK}</button>
            <h2 class="calc-title">Data</h2>
          </div>
        </div>

        <button type="button" class="drawer-row" id="exportAll">
          <span class="drawer-row-label">Export all data</span>
          <span class="drawer-row-value">JSON ›</span>
        </button>

        <button type="button" class="drawer-row" id="importAll" style="margin-top:8px;">
          <span class="drawer-row-label">Import from backup</span>
          <span class="drawer-row-value">choose file ›</span>
        </button>
        <input id="importFile" type="file" accept="application/json,.json" style="display:none;" />

        <button type="button" class="drawer-row" id="clearAll" style="margin-top:8px;">
          <span class="drawer-row-label">Clear all saved data</span>
          <span class="drawer-row-value">›</span>
        </button>

        <div class="rate-note">Export creates one JSON file (hisu-backup-YYYY-MM-DD.json) with holdings, goals, loans, budget and saved articles. Import restores it on this phone.</div>
      </div>
    `;

    container.querySelector('#dataBack').addEventListener('click', onBack);

    container.querySelector('#exportAll').addEventListener('click', async () => {
      try {
        const json = window.FHStore.exportAll();
        const blob = new Blob([json], { type: 'application/json' });
        const name = 'hisu-backup-' + new Date().toISOString().slice(0, 10) + '.json';

        if (window.FHSaveFile) {
          const res = await window.FHSaveFile.save(name, blob);
          if (onNotify) {
            if (res && res.ok) {
              onNotify(res.where === 'documents' ? 'Backup saved in Documents/HISU' :
                (res.where === 'share' ? 'Backup ready — save it' : 'Backup downloaded'));
            } else {
              onNotify('Backup could not be saved');
            }
          }
          return;
        }

        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = name; a.click();
        URL.revokeObjectURL(url);
        if (onNotify) onNotify('Backup exported');
      } catch (e) {
        if (onNotify) onNotify('Export not supported here');
      }
    });

    const fileInput = container.querySelector('#importFile');
    container.querySelector('#importAll').addEventListener('click', () => fileInput.click());

    fileInput.addEventListener('change', () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const res = window.FHStore.importAll(String(reader.result || ''));
        if (res && res.ok) {
          if (onNotify) onNotify('Backup restored');
          data(container, opts);
        } else if (onNotify) onNotify('That file could not be read');
      };
      reader.readAsText(file);
    });

    container.querySelector('#clearAll').addEventListener('click', () => {
      const ok = window.confirm('This will delete your holdings, goals, loans, budget and saved articles from this phone. Continue?');
      if (!ok) return;
      window.FHStore.clearAll();
      if (onNotify) onNotify('All saved data cleared');
      if (onClearData) onClearData();
      data(container, opts);
    });
  }


  // ---------- My money (holdings + budget + goals + loans ek jagah) ----------
  function mymoney(container, opts) {
    const { onBack, onOpenHoldings, onEditNumbers, onOpenGoals, onOpenLoans, onOpenNetWorth } = opts;
    const holdings = window.FHStore.instruments();
    const liabilities = window.FHStore.liabilities();
    const goals = window.FHStore.goals();
    const sum = window.FHInstruments.summary(holdings);
    const nw = window.FHNetWorth.compute(holdings, liabilities);
    const budget = window.FHBudget.totals();
    const goalRows = goals.map((g) => window.FHGoals.compute(g, holdings));
    const avg = goalRows.length ? goalRows.reduce((s, r) => s + r.progress, 0) / goalRows.length : 0;
    const emi = window.FHLoans.emiTotal(liabilities);
    const hidden = window.FHStore.moneyHidden();
    const mask = (v) => (hidden ? '••••••' : money(v));

    container.innerHTML = `
      <div class="calc-card">
        <div class="calc-header">
          <div class="calc-title-group">
            <button type="button" id="mmBack" class="back-btn" aria-label="Back">
              <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>
            </button>
            <h2 class="calc-title">My money</h2>
          </div>
        </div>

        <div class="home-grid">
          <button type="button" class="home-box" id="mmHoldings" style="--box-color:#0f766e;--box-soft:#e6f4f1;">
            <span class="home-box-title">Holdings</span>
            <span class="home-box-value">${holdings.length ? mask(sum.currentValue) : 'Add one'}</span>
            <span class="home-box-foot">${holdings.length} item${holdings.length === 1 ? '' : 's'} · invested ${mask(sum.invested)}</span>
          </button>

          <button type="button" class="home-box" id="mmBudget" style="--box-color:#2563eb;--box-soft:#eef3fa;">
            <span class="home-box-title">Budget</span>
            <span class="home-box-value">${budget.rate === null ? 'Add budget' : mask(budget.savings)}</span>
            <span class="home-box-foot">${budget.rate === null ? 'income + expenses' : Math.round(budget.rate) + '% saved · in ' + mask(budget.income)}</span>
          </button>

          <button type="button" class="home-box" id="mmGoals" style="--box-color:#4f46e5;--box-soft:#eef0fd;">
            <span class="home-box-title">Goals</span>
            <span class="home-box-value">${goals.length ? Math.round(avg) + '% done' : 'Add a goal'}</span>
            <span class="home-box-foot">${goals.length} goal${goals.length === 1 ? '' : 's'}</span>
          </button>

          <button type="button" class="home-box" id="mmLoans" style="--box-color:#b45309;--box-soft:#fdf3e6;">
            <span class="home-box-title">Loans</span>
            <span class="home-box-value">${liabilities.length ? mask(emi) + '/mo' : 'Add loan'}</span>
            <span class="home-box-foot">${liabilities.length} loan${liabilities.length === 1 ? '' : 's'} · EMI</span>
          </button>
        </div>

        <div class="mm-break">
          <div class="mm-row"><span>Assets</span><strong>${mask(nw.assetsTotal)}</strong></div>
          <div class="mm-row"><span>Loans</span><strong>${mask(nw.debtTotal)}</strong></div>
          <div class="mm-row total"><span>Net worth</span><strong>${mask(nw.netWorth)}</strong></div>
        </div>

        <button type="button" class="secondary-btn full-width" id="mmNet" style="margin-top:10px;">Net worth detail</button>
      </div>
    `;

    container.querySelector('#mmBack').addEventListener('click', onBack);
    container.querySelector('#mmHoldings').addEventListener('click', onOpenHoldings);
    container.querySelector('#mmBudget').addEventListener('click', onEditNumbers);
    container.querySelector('#mmGoals').addEventListener('click', onOpenGoals);
    container.querySelector('#mmLoans').addEventListener('click', onOpenLoans);
    container.querySelector('#mmNet').addEventListener('click', onOpenNetWorth);
  }

  return { render, holdings, plans, reading, data, mymoney };
})();
