/* js/ui-search.js — global search: tools, pages, articles, glossary, money data */
window.FHUISearch = (() => {
  const PAGES = [
    { id: 'holdings', label: 'Holdings', kw: 'fd rd ppf property gold assets instruments' },
    { id: 'numbers-form', label: 'Budget', kw: 'income expense salary rent budget savings' },
    { id: 'goals', label: 'Goals', kw: 'goal target education marriage retirement corpus' },
    { id: 'loans', label: 'Loans & EMIs', kw: 'loan emi home car personal credit card outstanding' },
    { id: 'networth', label: 'Net worth', kw: 'net worth assets liabilities balance sheet' },
    { id: 'reminders', label: 'Reminders', kw: 'reminder due date maturity emi tax' },
    { id: 'data', label: 'Data & backup', kw: 'export import backup csv clear' },
    { id: 'favourites', label: 'Favourites', kw: 'starred saved tools' },
    { id: 'reading', label: 'Saved reading', kw: 'bookmarks articles saved' },
    { id: 'about-you', label: 'About you', kw: 'name age retirement dependents risk slab profile' },
    { id: 'learn', label: 'Learn', kw: 'articles guides basics' },
    { id: 'glossary', label: 'Glossary', kw: 'terms meanings dictionary' },
    { id: 'learn-dates', label: 'Key dates', kw: 'advance tax itr deadline' },
    { id: 'learn-rates', label: 'Savings rates', kw: 'ppf ssy scss nsc kvp mis rates' }
  ];

  function norm(s) { return String(s || '').toLowerCase(); }

  function render(container, opts) {
    const q = norm(opts.query).trim();
    if (!q) { container.innerHTML = ''; return; }

    const tools = (window.FHRegistry || []).filter((t) =>
      norm(t.name).includes(q) || norm(t.shortLabel).includes(q) || norm(t.category).includes(q) ||
      (t.keywords || []).some((k) => norm(k).includes(q))
    ).slice(0, 8);

    const pages = PAGES.filter((p) => norm(p.label).includes(q) || norm(p.kw).includes(q)).slice(0, 6);

    const articles = ((window.FHLearnContent || {}).articles || []).filter((a) =>
      norm(a.title).includes(q) || norm(a.oneLine).includes(q) || norm(a.instrument).includes(q)
    ).slice(0, 6);

    const picks = ((window.FHPicks || {}).items || []).filter((a) =>
      norm(a.title).includes(q) || norm(a.intro).includes(q) || norm(a.tag).includes(q) ||
      norm((a.sections || []).map((s) => (s.h || '') + ' ' + (s.p || '')).join(' ')).includes(q)
    ).slice(0, 6);

    const gloss = (window.FHGlossary || []).filter((g) =>
      norm(g.term).includes(q) || norm(g.meaning).includes(q)
    ).slice(0, 6);

    const holdings = (window.FHStore.instruments() || []).filter((h) => norm(h.nickname).includes(q)).slice(0, 5);
    const goals = (window.FHStore.goals() || []).filter((g) => norm(g.name).includes(q)).slice(0, 5);
    const loans = (window.FHStore.liabilities() || []).filter((l) => norm(l.name).includes(q)).slice(0, 5);

    const total = tools.length + pages.length + articles.length + picks.length + gloss.length + holdings.length + goals.length + loans.length;

    if (!total) {
      container.innerHTML = `
        <div class="tools-card">
          <div class="empty-state">
            <div class="empty-title">Nothing found</div>
            <div class="empty-text">Try a shorter word — PPF, EMI, goal, gold.</div>
          </div>
        </div>`;
      return;
    }

    const block = (title, rows) => rows.length ? `
      <div class="tools-card">
        <div class="section-label">${title}</div>
        ${rows.join('')}
      </div>` : '';

    const row = (label, sub, attr) => `
      <button type="button" class="search-row" ${attr}>
        <span class="search-row-main">
          <span class="search-row-title">${label}</span>
          ${sub ? `<span class="search-row-sub">${sub}</span>` : ''}
        </span>
        <span class="search-row-arrow">›</span>
      </button>`;

    container.innerHTML = `
      <div class="page-head">
        <h1 class="page-title">Search</h1>
        <p class="page-sub">${total} result${total === 1 ? '' : 's'} for "${opts.query}"</p>
      </div>
      ${block('Tools', tools.map((t) => row(t.shortLabel || t.name, t.category, `data-tool="${t.id}"`)))}
      ${block('Pages', pages.map((p) => row(p.label, 'Screen', `data-page="${p.id}"`)))}
      ${block('Your money', [
        ...holdings.map((h) => row(h.nickname || 'Holding', 'Holding', `data-holding="${h.id}"`)),
        ...goals.map((g) => row(g.name, 'Goal', `data-goal="${g.id}"`)),
        ...loans.map((l) => row(l.name, 'Loan', `data-loan="${l.id}"`))
      ])}
      ${block('Smart Picks', picks.map((a) => row(a.title, (a.tag || 'GUIDE') + ' · ' + (a.readMinutes || 4) + ' min', `data-pick="${a.id}"`)))}
      ${block('Learn articles', articles.map((a) => row(a.title, a.instrument, `data-article="${a.id}"`)))}
      ${block('Glossary', gloss.map((g) => row(g.term, g.meaning ? g.meaning.slice(0, 70) : 'Term', `data-gloss="${g.term}"`)))}
    `;

    container.querySelectorAll('[data-tool]').forEach((el) => el.addEventListener('click', () => opts.onOpenTool(el.dataset.tool)));
    container.querySelectorAll('[data-page]').forEach((el) => el.addEventListener('click', () => opts.onOpenPage(el.dataset.page)));
    container.querySelectorAll('[data-article]').forEach((el) => el.addEventListener('click', () => opts.onOpenArticle(el.dataset.article)));
    container.querySelectorAll('[data-gloss]').forEach((el) => el.addEventListener('click', () => opts.onOpenPage('glossary')));
    container.querySelectorAll('[data-pick]').forEach((el) => el.addEventListener('click', () => {
      if (opts.onOpenPick) opts.onOpenPick(el.dataset.pick);
    }));
    container.querySelectorAll('[data-holding]').forEach((el) => el.addEventListener('click', () => opts.onOpenPage('holdings')));
    container.querySelectorAll('[data-goal]').forEach((el) => el.addEventListener('click', () => opts.onOpenPage('goals')));
    container.querySelectorAll('[data-loan]').forEach((el) => el.addEventListener('click', () => opts.onOpenPage('loans')));
  }

  return { render };
})();
