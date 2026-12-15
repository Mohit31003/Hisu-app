/* js/ui-home.js */
window.FHUIHome = (() => {
  const EXPAND_KEY = 'hisu_expanded_cats';
  let expandedCats = new Set();
  try { expandedCats = new Set(JSON.parse(localStorage.getItem(EXPAND_KEY) || '[]')); } catch (e) {}
  function saveExpanded() {
    try { localStorage.setItem(EXPAND_KEY, JSON.stringify([...expandedCats])); } catch (e) {}
  }
  const PER_SECTION = 3;   // 3 tools + 1 More tile = ek saaf row
  const PALETTES = [
    { bg: '#e8f3ee', fg: '#10b981' },
    { bg: '#e8effa', fg: '#2563eb' },
    { bg: '#faeee0', fg: '#b45309' },
    { bg: '#e6f4f1', fg: '#0f766e' },
    { bg: '#fbe7ec', fg: '#e11d48' },
    { bg: '#efe9fa', fg: '#7c3aed' }
  ];

  const CATEGORY_ORDER = [
    'Savings',
    'Investment',
    'Tax',
    'Planning',
    'Salary',
    'Loan',
    'Retirement'
  ];

  const CAT_COLORS = {
    Savings:    { bg: '#e6f4f1', fg: '#0f766e' },
    Investment: { bg: '#eef0fd', fg: '#4f46e5' },
    Tax:        { bg: '#fdeef2', fg: '#be123c' },
    Planning:   { bg: '#eef3fa', fg: '#2563eb' },
    Salary:     { bg: '#f3f0fb', fg: '#7c3aed' },
    Loan:       { bg: '#fdf3e6', fg: '#b45309' },
    Retirement: { bg: '#f0eefb', fg: '#6d28d9' }
  };

  function getPalette(tool, index) {
    const cat = CAT_COLORS[tool.category];
    if (cat && !tool.tileBg) return { bg: cat.bg, fg: cat.fg };
    return {
      bg: tool.tileBg || PALETTES[index % PALETTES.length].bg,
      fg: tool.tileFg || PALETTES[index % PALETTES.length].fg
    };
  }

  function shortLabelFor(tool) {
    if (tool.shortLabel) return tool.shortLabel;
    return String(tool.name || '').replace(/\s*Calculator$/i, '').trim();
  }

  function renderTiles(list, startIndex = 0) {
    return list.map((t, idx) => {
      const pal = getPalette(t, startIndex + idx);
      const label = shortLabelFor(t);
      const newBadge = t.isNew ? `<span class="new-dot" aria-label="New"></span>` : '';

      return `
        <button type="button" class="tool-tile" data-open-tool="${t.id}" style="--tile-bg:${pal.bg};--tile-fg:${pal.fg};">
          ${newBadge}
          <div class="tool-tile-box">${t.iconSVG}</div>
          <span class="tool-tile-name">${label}</span>
        </button>
      `;
    }).join('');
  }

  function render(container, { tools, filterQuery, onOpenTool, onOpenCompare, onOpenToolsSheet, onOpenBankRates }) {
    const q = (filterQuery || '').trim().toLowerCase();
    const ordered = [...tools].sort((a, b) => (a.rank || 999) - (b.rank || 999));

    function scoreTool(t) {
      if (!q) return 1;
      const name = (t.name || '').toLowerCase();
      const short = shortLabelFor(t).toLowerCase();
      const cat = (t.category || '').toLowerCase();
      const sub = (t.subtitle || '').toLowerCase();
      const kw = (t.keywords || []).map((k) => String(k).toLowerCase());

      if (short === q) return 100;
      if (short.startsWith(q)) return 95;
      if (name.startsWith(q)) return 90;
      if (kw.some((k) => k === q)) return 85;
      if (kw.some((k) => k.startsWith(q))) return 80;
      if (short.includes(q) || name.includes(q)) return 70;
      if (kw.some((k) => k.includes(q))) return 60;
      if (cat.includes(q)) return 50;
      if (sub.includes(q)) return 40;
      return 0;
    }

    const scored = ordered
      .map((t) => ({ tool: t, score: scoreTool(t) }))
      .filter((x) => x.score > 0);

    const filtered = (q ? scored.sort((a, b) => b.score - a.score) : scored)
      .map((x) => x.tool);

    if (!filtered.length) {
      container.innerHTML = `
        <div class="tools-card">
          <div style="text-align:center;color:var(--muted);padding:16px 0;">No matching tool found.</div>
        </div>
      `;
      return;
    }

    const extraCategories = Array.from(
      new Set(filtered.map((t) => t.category || 'General').filter((c) => !CATEGORY_ORDER.includes(c)))
    );
    const allCategories = [...CATEGORY_ORDER, ...extraCategories];

    let globalIdx = 0;
    const sectionsHTML = allCategories.map((cat) => {
      const catTools = filtered.filter((t) => (t.category || 'General') === cat);
      if (!catTools.length) return '';

      const canCollapse = !q && catTools.length > PER_SECTION + 1;
      const isOpen = expandedCats.has(cat);
      const shown = canCollapse && !isOpen ? catTools.slice(0, PER_SECTION) : catTools;
      const hiddenCount = catTools.length - shown.length;

      const tilesHTML = shown.map((t, idx) => {
        const pal = getPalette(t, idx);
        const label = shortLabelFor(t);
        const newBadge = t.isNew ? `<span class="new-dot" aria-label="New"></span>` : '';
        return `
          <button type="button" class="tool-tile" data-open-tool="${t.id}" style="--tile-bg:${pal.bg};--tile-fg:${pal.fg};">
            <div class="tool-tile-box">${t.iconSVG}${newBadge}</div>
            <span class="tool-tile-name">${label}</span>
          </button>
        `;
      }).join('');

      const moreHTML = (canCollapse || isOpen) && catTools.length > PER_SECTION ? `
        <button type="button" class="tool-tile more-tile" data-more-cat="${cat}">
          <div class="tool-tile-box more-box">${isOpen ? '&minus;' : '+' + hiddenCount}</div>
          <span class="tool-tile-name">${isOpen ? 'Less' : 'More'}</span>
        </button>
      ` : '';

      return `
        <section class="tools-card" data-category="${cat}">
          <div class="section-label">${cat}</div>
          <div class="tools-grid">${tilesHTML}${moreHTML}</div>
        </section>
      `;
    }).join('');

    const recentIds = (window.FHStore && !q) ? window.FHStore.recents() : [];
    const recentTools = recentIds
      .map((id) => tools.find((x) => x.id === id))
      .filter(Boolean)
      .slice(0, 5);

    const recentHTML = recentTools.length ? `
      <div class="recent-strip">
        <div class="section-label">Recently used</div>
        <div class="recent-chips">
          ${recentTools.map((x) => `
            <button type="button" class="recent-chip" data-open-tool="${x.id}">
              ${x.iconSVG}<span>${shortLabelFor(x)}</span>
            </button>
          `).join('')}
        </div>
      </div>
    ` : '';

    const entryHTML = q ? '' : `
      <div class="tools-entry">
        <button type="button" class="entry-card" id="entryCompare" style="--box-color:#2563eb;--box-soft:#eef3fa;">
          <span class="entry-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h10M4 17h10"/><path d="m17 4 3 3-3 3"/><path d="m17 14 3 3-3 3"/></svg></span>
          <span class="entry-title">Compare</span>
          <span class="entry-sub">2–3 instruments side by side</span>
        </button>
        <button type="button" class="entry-card" id="entryBankRates" style="--box-color:#b45309;--box-soft:#fdf3e6;">
          <span class="entry-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 10h18"/><path d="M5 10V21h14V10"/><path d="M12 3 3 8h18z"/><path d="M9 14v4M15 14v4"/></svg></span>
          <span class="entry-title">Bank rates</span>
          <span class="entry-sub">FD rates, 12 banks</span>
        </button>
        <button type="button" class="entry-card" id="entryAllTools" style="--box-color:#0f766e;--box-soft:#e6f4f1;">
          <span class="entry-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg></span>
          <span class="entry-title">All tools</span>
          <span class="entry-sub">${tools.length} calculators</span>
        </button>
      </div>
    `;

    container.innerHTML = entryHTML + recentHTML + sectionsHTML;

    const ec = container.querySelector('#entryCompare');
    if (ec) ec.addEventListener('click', () => { if (onOpenCompare) onOpenCompare(); });
    const eb = container.querySelector('#entryBankRates');
    if (eb) eb.addEventListener('click', () => { if (onOpenBankRates) onOpenBankRates(); });
    const ea = container.querySelector('#entryAllTools');
    if (ea) ea.addEventListener('click', () => { if (onOpenToolsSheet) onOpenToolsSheet(); });

    container.querySelectorAll('[data-open-tool]').forEach((el) => {
      el.addEventListener('click', () => onOpenTool(el.dataset.openTool));
    });

    container.querySelectorAll('[data-more-cat]').forEach((el) => {
      el.addEventListener('click', () => {
        const c = el.dataset.moreCat;
        if (expandedCats.has(c)) expandedCats.delete(c);
        else expandedCats.add(c);
        saveExpanded();
        render(container, { tools, filterQuery, onOpenTool, onOpenCompare, onOpenToolsSheet });
      });
    });
  }

  return { render };
})();