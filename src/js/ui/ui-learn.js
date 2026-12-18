/* js/ui-learn.js — Learn: box grid, category page, article page */
window.FHUILearn = (() => {
  const BACK = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`;

  const ICONS = {
    bank: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10 12 4l9 6"/><path d="M5 10v9h14v-9"/><path d="M9 19v-5h6v5"/></svg>`,
    receipt: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6"/><path d="M9 12h6"/></svg>`,
    trend: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l6-6 4 4 7-7"/><path d="M17 8h4v4"/></svg>`,
    home: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11.5 12 4l9 7.5"/><path d="M6.5 10v10h11V10"/></svg>`,
    wallet: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="3"/><path d="M8 7V5a4 4 0 018 0v2"/></svg>`,
    target: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/></svg>`,
    book: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5a2 2 0 012-2h12v18H6a2 2 0 01-2-2z"/><path d="M8 3v18"/></svg>`,
    calendar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 11h18"/></svg>`,
    percent: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 5 5 19"/><circle cx="7.5" cy="7.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/></svg>`
  };

  const DEADLINES = [
    { md: '06-15', date: '15 Jun', label: 'Advance tax — 1st installment', pct: '15%' },
    { md: '09-15', date: '15 Sep', label: 'Advance tax — 2nd installment', pct: '45%' },
    { md: '12-15', date: '15 Dec', label: 'Advance tax — 3rd installment', pct: '75%' },
    { md: '03-15', date: '15 Mar', label: 'Advance tax — last installment', pct: '100%' },
    { md: '07-31', date: '31 Jul', label: 'ITR filing (non-audit cases)', pct: '' },
    { md: '12-31', date: '31 Dec', label: 'Belated / revised ITR', pct: '' }
  ];

  function content() { return window.FHLearnContent || { categories: [], articles: [] }; }
  function articlesIn(catId) { return content().articles.filter((a) => a.category === catId); }
  function findArticle(id) { return content().articles.filter((a) => a.id === id)[0] || null; }
  function findCategory(id) { return content().categories.filter((c) => c.id === id)[0] || null; }

  function readTime(a) {
    const words = (a.how || []).join(' ').split(/\s+/).length + 80;
    return Math.max(2, Math.round(words / 200)) + ' min read';
  }

  function nextDeadline() {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let best = null;
    [now.getFullYear(), now.getFullYear() + 1].forEach((y) => {
      DEADLINES.forEach((d) => {
        const parts = d.md.split('-').map(Number);
        const dt = new Date(y, parts[0] - 1, parts[1]);
        if (dt >= today) {
          const days = Math.round((dt - today) / 86400000);
          if (!best || days < best.days) best = Object.assign({}, d, { days });
        }
      });
    });
    return best;
  }

  function ratesBlock() {
    const R = window.FHRates;
    const rate = (k, f) => (R ? R.get(k, f) : f);
    const rows = [
      ['PPF', rate('savings.ppf.rate', 7.1)],
      ['Sukanya Samriddhi', rate('savings.ssy.rate', 8.2)],
      ['SCSS', rate('savings.scss.rate', 8.2)],
      ['NSC', rate('savings.nsc.rate', 7.7)],
      ['KVP', rate('savings.kvp.rate', 7.5)],
      ['Post Office MIS', rate('savings.mis.rate', 7.4)]
    ];
    return `
      <div class="tools-card">
        <div class="section-label">Small savings rates</div>
        ${rows.map((r) => `<div class="rate-row"><span>${r[0]}</span><strong>${r[1]}%</strong></div>`).join('')}
        <div class="rate-note">Rates updated ${R ? R.updatedOn() : ''}. Confirm with your bank or post office before investing.</div>
      </div>
    `;
  }

  function deadlinesBlock() {
    const next = nextDeadline();
    return `
      ${next ? `
        <div class="next-card">
          <div class="next-label">Next deadline</div>
          <div class="next-title">${next.label}</div>
          <div class="next-days">${next.days === 0 ? 'Today' : next.days + ' day' + (next.days === 1 ? '' : 's') + ' left'} · ${next.date}</div>
        </div>
      ` : ''}
      <div class="tools-card">
        <div class="section-label">Key dates</div>
        ${DEADLINES.map((d) => `
          <div class="deadline-row">
            <div class="deadline-date">${d.date}</div>
            <div class="deadline-label">${d.label}</div>
            <div class="deadline-pct">${d.pct}</div>
          </div>
        `).join('')}
      </div>
    `;
  }

  /* ---------------- Learn tab ---------------- */

  const CAT_COLOR = {
    savings: ['#0f766e', '#e6f4f1'],
    tax: ['#be123c', '#fdeef2'],
    invest: ['#4f46e5', '#eef0fd'],
    loans: ['#b45309', '#fdf3e6'],
    salary: ['#7c3aed', '#f3f0fb'],
    retirement: ['#6d28d9', '#f0eefb'],
    basics: ['#2563eb', '#eef3fa']
  };

  function colorOf(catId) { return CAT_COLOR[catId] || ['#0f766e', '#e6f4f1']; }

  function progressOf(articleIds) {
    const read = window.FHStore.readMap ? window.FHStore.readMap() : {};
    const done = articleIds.filter((id) => read[id]).length;
    return { done, total: articleIds.length, pct: articleIds.length ? (done / articleIds.length) * 100 : 0 };
  }

  function startArticle() {
    const articles = content().articles;
    const read = window.FHStore.readMap ? window.FHStore.readMap() : {};
    const order = ['emergency-fund', 'fd', 'tax-regime', 'sip', 'emi'];
    for (let i = 0; i < order.length; i += 1) {
      const a = articles.filter((x) => x.id === order[i])[0];
      if (a && !read[a.id]) return a;
    }
    return articles.filter((a) => !read[a.id])[0] || articles[0];
  }

  function forYouArticles() {
    const articles = content().articles;
    const holdings = window.FHStore.instruments ? window.FHStore.instruments() : [];
    const goals = window.FHStore.goals ? window.FHStore.goals() : [];
    const ids = [];

    const map = { ppf: 'ppf', fd: 'fd', rd: 'rd', ssy: 'ssy', nsc: 'nsc', kvp: 'kvp', scss: 'scss', mis: 'mis' };
    holdings.forEach((h) => { if (map[h.type]) ids.push(map[h.type]); });
    if (goals.length) ids.push('retirement-corpus');
    if (window.FHStore.liabilities && window.FHStore.liabilities().length) ids.push('prepayment');
    if (!ids.length) ids.push('emergency-fund', 'inflation');

    const seen = {};
    return ids.filter((id) => (seen[id] ? false : (seen[id] = true)))
      .map((id) => articles.filter((a) => a.id === id)[0])
      .filter(Boolean)
      .slice(0, 2);
  }

  function tab(container, opts) {
    const { onOpenCategory, onOpenArticle, onOpenGlossary, onOpenDates, onOpenRates, onOpenPath, onBack, onOpenGovRates, onOpenBankRates } = opts;
    const cats = content().categories.filter((c) => articlesIn(c.id).length > 0);
    const all = content().articles;
    const readMapNow = window.FHStore.readMap ? window.FHStore.readMap() : {};
    const readDone = Object.keys(readMapNow).length;
    const prog = { done: readDone, total: all.length, pct: all.length ? (readDone / all.length) * 100 : 0 };
    const st = window.FHStore.streak ? window.FHStore.streak() : { count: 0 };
    const hero = startArticle();
    const paths = (window.FHLearnPaths || []);
    const picks = forYouArticles();
    const terms = (window.FHGlossary || []).length;

    container.innerHTML = `
      <div class="page-head">
        ${typeof onBack === 'function' ? `<button type="button" id="learnBack" class="back-btn" aria-label="Back" style="margin-bottom:6px;"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg></button>` : ''}
        <h1 class="page-title">Learn</h1>
        <p class="page-sub">Clear, practical lessons on Indian personal finance</p>
      </div>

      <div class="learn-progress">
        <div class="lp-top">
          <span class="lp-count">${prog.done} of ${prog.total} articles read</span>
          <span class="lp-pct">${Math.round(prog.pct)}%</span>
        </div>
        <div class="lp-bar"><span style="width:${prog.pct.toFixed(1)}%"></span></div>
        ${st.count > 1 ? `<div class="lp-streak">${st.count}-day reading streak</div>` : ''}
        ${(() => {
          const qs = window.FHQuiz ? window.FHQuiz.scores() : {};
          const keys = Object.keys(qs);
          if (!keys.length) return '';
          const total = keys.reduce((s, k) => s + qs[k].score, 0);
          const max = keys.reduce((s, k) => s + qs[k].total, 0);
          return `<div class="lp-quiz">${keys.length} quiz${keys.length === 1 ? '' : 'zes'} done · ${total}/${max} correct</div>`;
        })()}
      </div>

      ${hero ? `
        <button type="button" class="learn-hero" data-article="${hero.id}" style="--hc:${colorOf(hero.category)[0]};--hs:${colorOf(hero.category)[1]};">
          <span class="lh-kicker">${window.FHStore.isRead && window.FHStore.isRead(hero.id) ? 'Read again' : 'Start here'}</span>
          <span class="lh-title">${hero.title}</span>
          <span class="lh-sub">${hero.oneLine || hero.instrument || ''}</span>
          <span class="lh-meta">${readTime(hero)} · ${findCategory(hero.category) ? findCategory(hero.category).title : ''}</span>
        </button>
      ` : ''}

      <div class="home-section-head">
        <span class="home-section-title">Learning paths</span>
      </div>
      <div class="path-list">
        ${paths.map((p) => {
          const pr = progressOf(p.articles);
          return `
            <button type="button" class="path-card" data-path="${p.id}" style="--pc:${p.color};">
              <span class="path-main">
                <span class="path-title">${p.title}</span>
                <span class="path-sub">${p.sub}</span>
                <span class="path-bar"><span style="width:${pr.pct.toFixed(1)}%"></span></span>
              </span>
              <span class="path-count">${pr.done}/${pr.total}</span>
            </button>
          `;
        }).join('')}
      </div>

      ${picks.length ? `
        <div class="home-section-head">
          <span class="home-section-title">For you</span>
        </div>
        <div class="art-list">
          ${picks.map((a) => `
            <button type="button" class="art-row" data-article="${a.id}">
              <span class="art-title">${a.title}</span>
              <span class="art-meta">${a.instrument} · ${readTime(a)}</span>
            </button>
          `).join('')}
        </div>
      ` : ''}

      <div class="home-section-head">
        <span class="home-section-title">All topics</span>
      </div>
      <div class="cat-grid">
        ${cats.map((c) => {
          const n = articlesIn(c.id).length;
          const cp = progressOf(articlesIn(c.id).map((a) => a.id));
          const col = colorOf(c.id);
          return `
            <button type="button" class="cat-box" data-cat="${c.id}" style="--box-color:${col[0]};--box-soft:${col[1]};">
              <span class="cat-icon">${ICONS[c.icon] || ICONS.book}</span>
              <span class="cat-title">${c.title}</span>
              <span class="cat-sub">${c.sub}</span>
              <span class="cat-count">${cp.done}/${n} read</span>
            </button>
          `;
        }).join('')}
      </div>

      <div class="learn-tools-row">
        <button type="button" class="learn-tool" data-util="gov"><span>Govt rates</span><span class="lt-count">6</span></button>
        <button type="button" class="learn-tool" data-util="banks"><span>Bank rates</span><span class="lt-count">${(window.FHBankRates || { banks: [] }).banks.length}</span></button>
        <button type="button" class="learn-tool" data-util="glossary"><span>Glossary</span><span class="lt-count">${terms}</span></button>
        <button type="button" class="learn-tool" data-util="dates"><span>Key dates</span><span class="lt-count">6</span></button>
      </div>
    `;

    const learnBackBtn = container.querySelector('#learnBack');
    if (learnBackBtn && typeof onBack === 'function') learnBackBtn.addEventListener('click', onBack);

    container.querySelectorAll('[data-cat]').forEach((el) => {
      el.addEventListener('click', () => onOpenCategory(el.dataset.cat));
    });
    container.querySelectorAll('[data-article]').forEach((el) => {
      el.addEventListener('click', () => onOpenArticle(el.dataset.article));
    });
    container.querySelectorAll('[data-path]').forEach((el) => {
      el.addEventListener('click', () => onOpenPath && onOpenPath(el.dataset.path));
    });
    container.querySelectorAll('[data-util]').forEach((el) => {
      el.addEventListener('click', () => {
        const k = el.dataset.util;
        if (k === 'glossary') onOpenGlossary();
        else if (k === 'dates') onOpenDates();
        else if (k === 'rates') onOpenRates();
        else if (k === 'gov' && typeof onOpenGovRates === 'function') onOpenGovRates();
        else if (k === 'banks' && typeof onOpenBankRates === 'function') onOpenBankRates();
      });
    });
  }

  /* ---------------- Category page ---------------- */
  function category(container, catId, opts) {
    const { onBack, onOpenArticle, onOpenTool } = opts;
    const cat = findCategory(catId);
    const list = articlesIn(catId);
    if (!cat) { onBack(); return; }

    const tools = (cat.tools || []).map((id) => (window.FHRegistry || []).filter((t) => t.id === id)[0]).filter(Boolean);

    container.innerHTML = `
      <div class="calc-card">
        <div class="calc-header">
          <div class="calc-title-group">
            <button type="button" id="catBack" class="back-btn" aria-label="Back">${BACK}</button>
            <h2 class="calc-title">${cat.title}</h2>
          </div>
        </div>
        <p class="guide-summary">${cat.sub}</p>

        <div class="art-list">
          ${list.map((a) => `
            <button type="button" class="art-row" data-article="${a.id}">
              <span class="art-title">${a.title}</span>
              <span class="art-meta">${a.instrument} · ${readTime(a)}</span>
            </button>
          `).join('')}
        </div>

        ${tools.length ? `
          <div class="section-label" style="margin-top:16px;">Tools for ${cat.title.toLowerCase()}</div>
          <div class="tools-grid">
            ${tools.map((t) => `
              <button type="button" class="tool-tile" data-tool="${t.id}">
                <div class="tool-tile-box">${t.iconSVG}</div>
                <span class="tool-tile-name">${t.shortLabel || t.name}</span>
              </button>
            `).join('')}
          </div>
        ` : ''}
      </div>
    `;

    container.querySelector('#catBack').addEventListener('click', onBack);
    container.querySelectorAll('[data-article]').forEach((el) => {
      el.addEventListener('click', () => onOpenArticle(el.dataset.article));
    });
    container.querySelectorAll('[data-tool]').forEach((el) => {
      el.addEventListener('click', () => onOpenTool(el.dataset.tool));
    });
  }

  /* ---------------- Article page ---------------- */
  function termsInArticle(a) {
    const all = window.FHGlossary || [];
    const hay = [a.title, a.instrument, a.oneLine].concat(a.how || []).join(' ').toLowerCase();
    const out = [];
    all.forEach((g) => {
      if (out.length >= 5) return;
      const term = (g.term || '').toLowerCase();
      if (term.length < 4) return;
      if (hay.indexOf(term) >= 0) out.push(g);
    });
    return out;
  }

  function article(container, articleId, opts) {
    const { onBack, onOpenArticle, onOpenTool, onNotify } = opts;
    const a = findArticle(articleId);
    if (!a) { onBack(); return; }

    const cat = findCategory(a.category);
    const col = colorOf(a.category);
    const related = (a.related || []).map(findArticle).filter(Boolean);
    const saved = window.FHStore.isSaved ? window.FHStore.isSaved(a.id) : false;
    const terms = termsInArticle(a);
    const wasRead = window.FHStore.isRead ? window.FHStore.isRead(a.id) : false;
    if (window.FHStore.markRead) window.FHStore.markRead(a.id);

    container.innerHTML = `
      <div class="calc-card art-card">
        <div class="art-cover" style="background:linear-gradient(140deg, ${col[0]}, ${col[0]}cc);">
          <button type="button" id="artBack" class="art-back" aria-label="Back">${BACK}</button>
          <div class="art-cover-kicker">${cat ? cat.title : ''}</div>
          <div class="art-cover-title">${a.title}</div>
          <div class="art-cover-meta">${readTime(a)} · ${a.instrument}</div>
        </div>

        <div class="art-body">
          <div class="art-badges">
            ${wasRead ? '<span class="art-badge done">Read</span>' : '<span class="art-badge new">New for you</span>'}
            <span class="art-badge">${readTime(a)}</span>
            <span class="art-badge">Updated ${content().updatedOn}</span>
            <button type="button" id="listenArt" class="art-badge listen">Listen</button>
          </div>

          <div class="art-one">
            <div class="art-one-label">In one line</div>
            <div class="art-one-text">${a.oneLine}</div>
          </div>

          <div class="art-section">
            <div class="art-h">How it works</div>
            ${(a.how || []).map((h) => `<div class="art-para">${h}</div>`).join('')}
          </div>

          ${a.numbers ? `
            <div class="art-numbers">
              <div class="art-h small">With numbers</div>
              <div class="art-num-text">${a.numbers.text}</div>
              ${a.numbers.toolId ? `<button type="button" class="art-try" data-tool="${a.numbers.toolId}">Try it with your numbers ›</button>` : ''}
            </div>
          ` : ''}

          <div class="art-two">
            <div class="art-col">
              <div class="art-h small">Good for</div>
              ${(a.suits || []).map((s) => `<div class="art-yes">${s}</div>`).join('')}
            </div>
            <div class="art-col">
              <div class="art-h small">Not for</div>
              ${(a.notSuits || []).map((s) => `<div class="art-no">${s}</div>`).join('')}
            </div>
          </div>

          ${(a.watch || []).length ? `
            <details class="art-mistakes">
              <summary>Common mistakes (${(a.watch || []).length})</summary>
              ${(a.watch || []).map((s) => `<div class="art-watch">${s}</div>`).join('')}
            </details>
          ` : ''}

          ${terms.length ? `
            <details class="art-terms">
              <summary>Terms in this article (${terms.length})</summary>
              ${terms.map((g) => `<div class="art-term"><strong>${g.term}</strong> — ${g.text}</div>`).join('')}
            </details>
          ` : ''}

          <div class="art-actions">
            <button type="button" id="saveArt" class="art-save ${saved ? 'on' : ''}">${saved ? 'Saved' : 'Save article'}</button>
          </div>

          <div id="quizSlot"></div>
          <div id="artOffer"></div>

          ${related.length ? `
            <div class="art-section">
              <div class="art-h">Read next</div>
              <div class="art-list">
                ${related.map((r) => `
                  <button type="button" class="art-row" data-article="${r.id}">
                    <span class="art-title">${r.title}</span>
                    <span class="art-meta">${r.instrument} · ${readTime(r)}</span>
                  </button>
                `).join('')}
              </div>
            </div>
          ` : ''}

          <div class="rate-note">General information, not financial advice. Rates and rules change — confirm with the official source before you act.</div>
        </div>
      </div>
    `;

    const artOffer = container.querySelector('#artOffer');
    /* offer removed */

    // quiz
    const quizSlot = container.querySelector('#quizSlot');
    if (quizSlot && window.FHQuiz && window.FHQuiz.has(a.id)) {
      const qs = window.FHQuiz.get(a.id);
      let answered = 0;
      let correct = 0;
      quizSlot.innerHTML = `
        <div class="quiz-card">
          <div class="quiz-head">
            <span>Quick check</span>
            <span class="quiz-count">${qs.length} questions</span>
          </div>
          ${qs.map((q, qi) => `
            <div class="quiz-q" data-q="${qi}">
              <div class="quiz-text">${qi + 1}. ${q.q}</div>
              <div class="quiz-opts">
                ${q.options.map((o, oi) => `<button type="button" class="quiz-opt" data-q="${qi}" data-o="${oi}">${o}</button>`).join('')}
              </div>
              <div class="quiz-why" hidden>${q.why}</div>
            </div>
          `).join('')}
          <div class="quiz-score" hidden></div>
        </div>
      `;

      quizSlot.querySelectorAll('.quiz-opt').forEach((btn) => {
        btn.addEventListener('click', () => {
          const qi = Number(btn.dataset.q);
          const oi = Number(btn.dataset.o);
          const q = qs[qi];
          const box = quizSlot.querySelector('.quiz-q[data-q="' + qi + '"]');
          if (box.dataset.done) return;
          box.dataset.done = '1';

          box.querySelectorAll('.quiz-opt').forEach((b, bi) => {
            b.classList.add('locked');
            if (bi === q.a) b.classList.add('right');
            else if (bi === oi) b.classList.add('wrong');
          });
          const why = box.querySelector('.quiz-why');
          why.hidden = false;

          answered += 1;
          if (oi === q.a) correct += 1;

          if (answered === qs.length) {
            const sc = quizSlot.querySelector('.quiz-score');
            sc.hidden = false;
            sc.textContent = 'Score: ' + correct + ' of ' + qs.length + (correct === qs.length ? ' — perfect' : '');
            if (window.FHQuiz) window.FHQuiz.save(a.id, correct, qs.length);
            if (window.FHBadgeToast) setTimeout(() => window.FHBadgeToast.check(), 400);
            if (opts.onNotify) opts.onNotify('Quiz saved: ' + correct + '/' + qs.length);
          }
        });
      });
    }

    if (opts.focusQuiz) {
      setTimeout(() => {
        const q = container.querySelector('.quiz-card');
        if (q) { q.scrollIntoView({ behavior: 'smooth', block: 'center' }); q.classList.add('quiz-focus'); }
      }, 250);
    }

    container.querySelector('#artBack').addEventListener('click', onBack);

    const saveBtn = container.querySelector('#saveArt');
    if (saveBtn) saveBtn.addEventListener('click', () => {
      const now = window.FHStore.toggleSaved(a.id);
      saveBtn.textContent = now ? 'Saved' : 'Save article';
      saveBtn.classList.toggle('on', now);
      if (onNotify) onNotify(now ? 'Saved to your reading list' : 'Removed from saved');
    });

    // listen (Web Speech API — device par chalta hai)
    const listenBtn = container.querySelector('#listenArt');
    if (listenBtn) listenBtn.addEventListener('click', () => {
      if (!('speechSynthesis' in window)) { if (onNotify) onNotify('Listening is not supported here'); return; }
      if (window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
        listenBtn.textContent = 'Listen';
        return;
      }
      const text = [a.title, a.oneLine].concat(a.how || []).join('. ');
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-IN';
      u.rate = 0.95;
      u.onend = () => { listenBtn.textContent = 'Listen'; };
      listenBtn.textContent = 'Stop';
      window.speechSynthesis.speak(u);
    });

    container.querySelectorAll('[data-article]').forEach((el) => {
      el.addEventListener('click', () => onOpenArticle(el.dataset.article));
    });
    container.querySelectorAll('[data-tool]').forEach((el) => {
      el.addEventListener('click', () => onOpenTool(el.dataset.tool));
    });
  }

  /* ---------------- path page ---------------- */
  function path(container, pathId, opts) {
    const { onBack, onOpenArticle } = opts;
    const all = window.FHLearnPaths || [];
    const p = all.filter((x) => x.id === pathId)[0];
    if (!p) { onBack(); return; }

    const articles = p.articles.map(findArticle).filter(Boolean);
    const pr = progressOf(p.articles);
    const read = window.FHStore.readMap ? window.FHStore.readMap() : {};
    const next = articles.filter((a) => !read[a.id])[0] || articles[0];

    container.innerHTML = `
      <div class="calc-card">
        <div class="calc-header">
          <div class="calc-title-group">
            <button type="button" id="pathBack" class="back-btn" aria-label="Back">${BACK}</button>
            <h2 class="calc-title">${p.title}</h2>
          </div>
        </div>

        <div class="path-head" style="--pc:${p.color};">
          <div class="path-head-sub">${p.sub}</div>
          <div class="path-head-bar"><span style="width:${pr.pct.toFixed(1)}%"></span></div>
          <div class="path-head-count">${pr.done} of ${pr.total} done</div>
        </div>

        <div class="path-steps">
          ${articles.map((a, i) => `
            <button type="button" class="path-step ${read[a.id] ? 'done' : ''}" data-article="${a.id}">
              <span class="ps-num">${read[a.id] ? '✓' : (i + 1)}</span>
              <span class="ps-main">
                <span class="ps-title">${a.title}</span>
                <span class="ps-meta">${readTime(a)} · ${a.instrument}${(window.FHQuiz && window.FHQuiz.scoreFor(a.id)) ? ' · quiz ' + window.FHQuiz.scoreFor(a.id).score + '/' + window.FHQuiz.scoreFor(a.id).total : ''}</span>
              </span>
            </button>
          `).join('')}
        </div>

        ${next ? `<button type="button" id="pathNext" class="ob-next" style="margin-top:14px;">${pr.done ? 'Continue' : 'Start'}: ${next.instrument}</button>` : ''}
      </div>
    `;

    container.querySelector('#pathBack').addEventListener('click', onBack);
    container.querySelectorAll('[data-article]').forEach((el) => {
      el.addEventListener('click', () => onOpenArticle(el.dataset.article));
    });
    const nb = container.querySelector('#pathNext');
    if (nb && next) nb.addEventListener('click', () => onOpenArticle(next.id));
  }

  function dates(container, opts) {
    const next = nextDeadline();
    container.innerHTML = `
      <div class="calc-card">
        <div class="calc-header">
          <div class="calc-title-group">
            <button type="button" id="datesBack" class="back-btn" aria-label="Back">${BACK}</button>
            <h2 class="calc-title">Key dates</h2>
          </div>
        </div>
        ${next ? `
          <div class="next-card" style="margin-bottom:12px;">
            <div class="next-label">Next deadline</div>
            <div class="next-title">${next.label}</div>
            <div class="next-days">${next.days === 0 ? 'Today' : next.days + ' day' + (next.days === 1 ? '' : 's') + ' left'} · ${next.date}</div>
          </div>
        ` : ''}
        ${DEADLINES.map((d) => `
          <div class="deadline-row">
            <div class="deadline-date">${d.date}</div>
            <div class="deadline-label">${d.label}</div>
            <div class="deadline-pct">${d.pct}</div>
          </div>
        `).join('')}
        <div class="rate-note">Advance tax is paid in four instalments if TDS does not cover your tax. Confirm dates with the income tax department.</div>
      </div>
    `;
    container.querySelector('#datesBack').addEventListener('click', opts.onBack);
  }

  /* ---------------- Savings rates page ---------------- */

  function rates(container, opts) {
    const R = window.FHRates;
    const rate = (k, f) => (R ? R.get(k, f) : f);
    const rows = [
      ['PPF', rate('savings.ppf.rate', 7.1), '15 years'],
      ['Sukanya Samriddhi', rate('savings.ssy.rate', 8.2), '21 years'],
      ['SCSS', rate('savings.scss.rate', 8.2), '5 years'],
      ['NSC', rate('savings.nsc.rate', 7.7), '5 years'],
      ['KVP', rate('savings.kvp.rate', 7.5), 'Doubles in ~9y 7m'],
      ['Post Office MIS', rate('savings.mis.rate', 7.4), '5 years']
    ];
    container.innerHTML = `
      <div class="calc-card">
        <div class="calc-header">
          <div class="calc-title-group">
            <button type="button" id="ratesBack" class="back-btn" aria-label="Back">${BACK}</button>
            <h2 class="calc-title">Savings rates</h2>
          </div>
        </div>
        ${rows.map((r) => `
          <div class="rate-row">
            <span>${r[0]}<span class="rate-sub">${r[2]}</span></span>
            <strong>${r[1]}%</strong>
          </div>
        `).join('')}
        <div class="rate-note">Rates updated ${R ? R.updatedOn() : ''}. The government revises small savings rates every quarter — confirm before investing.</div>
      </div>
    `;
    container.querySelector('#ratesBack').addEventListener('click', opts.onBack);
  }

  /* ---------------- Category page ---------------- */

  return { tab, category, article, path, dates, rates };
})();
