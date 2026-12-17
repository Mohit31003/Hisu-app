/* js/ui-money.js — My Money dashboard + sub pages */
window.FHUIMoney = (() => {
  const PLAN_TOOLS = ['goal-planner', 'emergency-fund', 'retirement', 'child-education', 'sip-inflation'];
  const SPLIT_COLORS = ['#0f766e', '#2563eb', '#7c3aed', '#b45309', '#e11d48', '#0891b2', '#65a30d', '#9333ea'];
  const BACK = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`;

  const money = (v) => window.FHFormat.money(v);

  function fmtDate(d) {
    try { return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); }
    catch (e) { return String(d); }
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

  const QUICK_IDS = ['fd', 'sip', 'ppf', 'emi', 'income-tax', 'retirement', 'emergency-fund', 'goal-planner'];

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

  function render(container, opts) {
    const {
      onOpenTool, onNotify, onAddHolding, onEditNumbers,
      onOpenArticle, onOpenHoldings, onOpenPlans, onOpenReading,
      onOpenFavourites, onOpenGoals, onOpenNetWorth, onOpenData, onOpenLoans, onOpenReminders,
      onOpenBankRates, onGoTab
    } = opts;

    const tools = window.FHRegistry || [];
    const profile = window.FHStore.profile();
    const holdings = window.FHStore.instruments();
    const liabilities = window.FHStore.liabilities();
    const goals = window.FHStore.goals();
    const sum = window.FHInstruments.summary(holdings);
    const nw = window.FHNetWorth.compute(holdings, liabilities);
    const budget = window.FHBudget.totals();
    const goalRows = goals.map((g) => window.FHGoals.compute(g, holdings));
    const avgProgress = goalRows.length ? goalRows.reduce((s, r) => s + r.progress, 0) / goalRows.length : 0;
    const emiTotal = window.FHLoans.emiTotal(liabilities);
    const rem = window.FHReminders.summary(null, 30);
    const articles = (window.FHLearnContent || { articles: [] }).articles || [];
    const reading = window.FHStore.reading();
    // newest articles pehle (array ke aakhir me naye hote hain)
    const newest = articles.slice().reverse();
    const suggestArticle = newest.filter((a) => reading.indexOf(a.id) === -1)[0] || newest[0];
    const isNewArticle = suggestArticle && newest.slice(0, 3).some((a) => a.id === suggestArticle.id);

    const empty = !holdings.length && !goals.length && !profile.income && !liabilities.length;

    const quick = QUICK_IDS.map((id) => tools.find((t) => t.id === id)).filter(Boolean).slice(0, 8);

    const hidden = window.FHStore.moneyHidden();
    const mask = (v) => (hidden ? '••••••' : money(v));

    container.innerHTML = `
      <div class="home-hero">
        <div class="home-hero-row">
          <div style="min-width:0;">
            <div class="hero-kicker">Net worth</div>
            <div class="hero-big">${mask(nw.netWorth)}</div>
            <div class="hero-sub">Assets ${mask(nw.assetsTotal)} · Loans ${mask(nw.debtTotal)}</div>
            ${sum.gain ? `<div class="hero-chip">${sum.gain >= 0 ? '▲' : '▼'} ${mask(Math.abs(sum.gain))} gain on holdings</div>` : ''}
          </div>
          <div class="hero-side">
            ${ring(avgProgress)}
            <button type="button" class="hero-eye" id="heroEye" aria-label="Hide or show the balance" aria-label="${hidden ? 'Show' : 'Hide'} amounts">
              ${hidden
                ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 3l18 18"/><path d="M10.6 6.2A9.9 9.9 0 0 1 12 6c5 0 9 4.5 9 6 0 .6-.6 1.7-1.7 2.8"/><path d="M6.2 8.3C4.3 9.6 3 11.2 3 12c0 1.5 4 6 9 6 1 0 2-.2 2.9-.5"/></svg>'
                : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="2.6"/></svg>'}
            </button>
          </div>
        </div>

        <div class="hero-mm">
          <button type="button" class="hero-mm-head" data-page="mymoney">
            <span>My money</span><span class="hero-mm-arrow">›</span>
          </button>
          <div class="hero-mm-row">
            <button type="button" class="hero-mm-item" data-page="holdings">
              <span class="hero-mm-val">${holdings.length}</span>
              <span class="hero-mm-lbl">Holdings</span>
            </button>
            <button type="button" class="hero-mm-item" data-page="numbers">
              <span class="hero-mm-val">${budget.rate === null ? '—' : Math.round(budget.rate) + '%'}</span>
              <span class="hero-mm-lbl">Budget</span>
            </button>
            <button type="button" class="hero-mm-item" data-page="goals">
              <span class="hero-mm-val">${goals.length}</span>
              <span class="hero-mm-lbl">Goals</span>
            </button>
            <button type="button" class="hero-mm-item" data-page="loans">
              <span class="hero-mm-val">${liabilities.length ? money(emiTotal) : '₹0'}</span>
              <span class="hero-mm-lbl">EMI</span>
            </button>
          </div>
        </div>
      </div>



      ${(() => {
        const list = window.FHInsights ? window.FHInsights.top(2) : [];
        if (!list.length) return '';
        return `
          <div class="tip-card">
            <div class="tip-head">For you</div>
            ${list.map((x, i) => `
              <div class="tip-row tone-${x.tone}">
                <div class="tip-title">${x.title}</div>
                <div class="tip-body">${x.body}</div>
                ${x.why ? `<div class="tip-why">${x.why}</div>` : ''}
                <div class="tip-actions">
                  <button type="button" class="tip-act" data-insight="${i}">${x.action.label} ›</button>
                  <button type="button" class="tip-snooze" data-snooze="${x.id}">Snooze</button>
                </div>
              </div>
            `).join('')}
          </div>`;
      })()}

      ${window.FHUIArticles ? window.FHUIArticles.homeSection(4) : ''}

      ${empty && !(window.FHInsights && window.FHInsights.top(1).length) ? `
        <div class="calc-card">
          <div class="empty-title">Your dashboard is empty</div>
          <div class="empty-text" style="margin:6px 0 12px;">Two steps and this becomes your money dashboard.</div>
          <button type="button" class="secondary-btn full-width" id="startHolding">1. Add your first holding</button>
          <button type="button" class="secondary-btn full-width" id="startBudget" style="margin-top:8px;">2. Set up your budget</button>
        </div>
      ` : ''}

      ${(() => {
        const sets = window.FHRateSets || {};
        const banks = (window.FHBankRates && window.FHBankRates.banks) || [];
        const bestBank = banks.reduce((m, b) => Math.max(m, Number(b.rates && b.rates['3y']) || 0), 0);
        const topOf = (id) => {
          const d = sets[id];
          if (!d || !d.items || !d.items.length) return null;
          const asc = d.sortDir === 'asc';
          return d.items.slice().sort((a, b) => {
            const x = Number(a.score) || 0;
            const y = Number(b.score) || 0;
            return asc ? x - y : y - x;
          })[0];
        };
        const cards = topOf('credit-cards');
        const loans = topOf('home-loans');
        const savings = topOf('savings-accounts');
        const ins = topOf('insurance');
        const boxes = [
          { id: 'bank-rates', icon: '🏦', title: 'Bank FD rates', sub: bestBank ? 'Best ' + bestBank + '% · 3 yr' : 'See rates', color: '#0f766e', soft: '#e6f4f1' },
          { id: 'credit-cards', icon: '💳', title: 'Credit cards', sub: cards ? cards.highlight + ' · ' + cards.name : 'Compare cards', color: '#2563eb', soft: '#eef3fa' },
          { id: 'home-loans', icon: '🏠', title: 'Home loans', sub: loans ? 'Best ' + loans.highlight : 'See rates', color: '#b45309', soft: '#fdf3e6' },
          { id: 'savings-accounts', icon: '💰', title: 'Savings a/c', sub: savings ? 'Best ' + savings.highlight : 'See rates', color: '#4f46e5', soft: '#eef0fd' },
          { id: 'insurance', icon: '🛡️', title: 'Health insurance', sub: ins ? ins.highlight : 'Plans dekho', color: '#be123c', soft: '#fdeef1' }
        ];
        return `
          <div class="home-section-head">
            <span class="home-section-title">Rates &amp; picks</span>
          </div>
          <div class="home-grid">
            ${boxes.map((b) => `
              <button type="button" class="home-box" data-rates="${b.id}" style="--box-color:${b.color};--box-soft:${b.soft};">
                <span class="home-box-icon" style="font-size:1.1rem;">${b.icon}</span>
                <span class="home-box-title">${b.title}</span>
                <span class="home-box-value" style="font-size:.8rem;">${b.sub}</span>
              </button>
            `).join('')}
          </div>
        `;
      })()}


      ${(() => {
        const list = window.FHUINews ? window.FHUINews.items().slice(0, 3) : [];
        if (!list.length) return '';
        return `
          <div class="home-section-head">
            <span class="home-section-title">News</span>
            <button type="button" class="home-section-link" id="homeNewsMore">More</button>
          </div>
          <div class="nw-list home-news">
            ${list.map((n) => `
              <a class="nw-row" href="${String(n.url || '#').replace(/"/g, '&quot;')}" target="_blank" rel="noopener">
                <div class="nw-title">${String(n.title).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))}</div>
                <div class="nw-meta">${String(n.source || '')}${n.date ? ' · ' + n.date : ''}</div>
              </a>
            `).join('')}
          </div>
        `;
      })()}

      <div class="home-section-head">
        <span class="home-section-title">Quick tools</span>
        <button type="button" class="home-section-link" id="openAllTools">All tools</button>
      </div>
      <div class="quick-tools">
        ${quick.map((t) => {
          const col = CAT_COLOR[t.category] || ['#0f766e', '#e6f4f1'];
          return `
            <button type="button" class="quick-tool" data-tool="${t.id}" style="--qt-bg:${col[1]};--qt-fg:${col[0]};">
              <span class="quick-tool-box">${t.iconSVG}</span>
              <span class="quick-tool-name">${t.shortLabel || t.name}</span>
            </button>
          `;
        }).join('')}
      </div>



      <div class="home-section-head">
        <span class="home-section-title">More</span>
      </div>
      <div class="quick-tools" style="grid-template-columns:repeat(4,1fr);">
        <button type="button" class="quick-tool" data-page="networth"><span class="quick-tool-box" style="--qt-bg:#e6f4f1;--qt-fg:#0f766e;">${ICONS_HOME.networth}</span><span class="quick-tool-name">Net worth</span></button>
        <button type="button" class="quick-tool" data-page="data"><span class="quick-tool-box" style="--qt-bg:#eef3fa;--qt-fg:#2563eb;"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg></span><span class="quick-tool-name">Data</span></button>
        <button type="button" class="quick-tool" data-page="favourites"><span class="quick-tool-box" style="--qt-bg:#fdf3e6;--qt-fg:#b45309;"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.8 6.2 20.9l1.1-6.5L2.6 9.8l6.5-.9z"/></svg></span><span class="quick-tool-name">Favourites</span></button>
        <button type="button" class="quick-tool" data-page="reading"><span class="quick-tool-box" style="--qt-bg:#f0eefb;--qt-fg:#6d28d9;"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 5a2 2 0 012-2h12v18H6a2 2 0 01-2-2z"/><path d="M8 3v18"/></svg></span><span class="quick-tool-name">Reading</span></button>
      </div>
    `;

    const insightList = window.FHInsights ? window.FHInsights.top(2) : [];
    container.querySelectorAll('[data-snooze]').forEach((b) => {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        if (window.FHInsights && window.FHInsights.snooze) window.FHInsights.snooze(b.dataset.snooze);
        render(container, opts);
      });
    });
    container.querySelectorAll('[data-insight]').forEach((b) => {
      b.addEventListener('click', () => {
        const x = insightList[Number(b.dataset.insight)];
        if (!x) return;
        const a = x.action || {};
        if (a.type === 'tool' && a.id) return onOpenTool(a.id);
        if (a.type === 'bankRates') return onOpenBankRates ? onOpenBankRates() : null;
        if (a.type === 'category' && opts.onOpenLearnCategory) return opts.onOpenLearnCategory(a.id);
        if (a.type === 'page') {
          const pg = a.page;
          if (pg === 'holdings') return onOpenHoldings();
          if (pg === 'numbers' || pg === 'numbers-form') return onEditNumbers();
          if (pg === 'goals') return onOpenGoals();
          if (pg === 'loans') return onOpenLoans();
          if (pg === 'networth') return onOpenNetWorth();
          if (pg === 'tools') return onGoTab ? onGoTab('tools') : null;
          if (pg === 'learn') return onGoTab ? onGoTab('more') : null;
        }
      });
    });

    container.querySelectorAll('[data-page]').forEach((el) => {
      el.addEventListener('click', () => {
        const pg = el.dataset.page;
        if (pg === 'holdings') onOpenHoldings();
        else if (pg === 'numbers') onEditNumbers();
        else if (pg === 'goals') onOpenGoals();
        else if (pg === 'loans') onOpenLoans();
        else if (pg === 'networth') onOpenNetWorth();
        else if (pg === 'data') onOpenData();
        else if (pg === 'favourites') onOpenFavourites();
        else if (pg === 'reading') onOpenReading();
        else if (pg === 'reminders') onOpenReminders();
        else if (pg === 'mymoney' && opts.onOpenMyMoney) opts.onOpenMyMoney();
        else if (pg === 'bank-rates' && onOpenBankRates) onOpenBankRates();
      });
    });

    const artSeeAll = container.querySelector('#artSeeAll');
    if (artSeeAll && opts.onOpenPicks) artSeeAll.addEventListener('click', () => opts.onOpenPicks());
    container.querySelectorAll('[data-art]').forEach((b) => {
      b.addEventListener('click', () => {
        const list = window.FHUIArticles ? window.FHUIArticles.all() : [];
        const a = list[Number(b.dataset.art)];
        if (a && opts.onOpenPick) opts.onOpenPick(a.id);
      });
    });

    const newsMore = container.querySelector('#homeNewsMore');
    if (newsMore && opts.onOpenNews) newsMore.addEventListener('click', () => opts.onOpenNews());

    container.querySelectorAll('[data-rates]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = el.dataset.rates;
        // bank-rates ka apna screen hai (tenure sort), baaki generic screen
        if (id === 'bank-rates') {
          if (onOpenBankRates) return onOpenBankRates();
          return;
        }
        if (opts.onOpenRates) return opts.onOpenRates(id);
      });
    });

    container.querySelectorAll('[data-tool]').forEach((el) => {
      el.addEventListener('click', () => onOpenTool(el.dataset.tool));
    });

    container.querySelectorAll('[data-article]').forEach((el) => {
      el.addEventListener('click', () => onOpenArticle(el.dataset.article));
    });

    const eye = container.querySelector('#heroEye');
    if (eye) eye.addEventListener('click', () => {
      window.FHStore.setMoneyHidden(!window.FHStore.moneyHidden());
      render(container, opts);
    });



    const sh = container.querySelector('#startHolding');
    if (sh) sh.addEventListener('click', onAddHolding);
    const sb = container.querySelector('#startBudget');
    if (sb) sb.addEventListener('click', onEditNumbers);
    const allTools = container.querySelector('#openAllTools');
    if (allTools) allTools.addEventListener('click', () => { state_tools(); });
    const openLearn = container.querySelector('#openLearn');
    if (openLearn) openLearn.addEventListener('click', () => { state_learn(); });

    function state_tools() { if (opts.onOpenToolsSheet) opts.onOpenToolsSheet(); else if (opts.onGoTab) opts.onGoTab('tools'); }
    function state_learn() { if (opts.onGoTab) opts.onGoTab('more'); }
  }

  /* ---------------- holdings page ---------------- */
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
