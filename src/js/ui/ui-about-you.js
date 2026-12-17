/* js/ui/ui-about-you.js — profile dashboard (edit form alag page me) */
window.FHUIAboutYou = (() => {
  const BACK = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`;

  function initials(name) {
    const n = (name || '').trim();
    if (!n) return 'H';
    return n.split(/\s+/).slice(0, 2).map((x) => x[0].toUpperCase()).join('');
  }

  function render(container, opts) {
    const { onBack, onEditProfile, onStartQuiz, onSavedArticles, onOpenCategory, onOpenArticle } = opts;
    const p = window.FHStore.profile();
    const st = window.FHQuiz && window.FHQuiz.stats ? window.FHQuiz.stats() : { read: 0, articles: 0, done: 0, pct: 0, streak: 0, best: null, weakest: null };
    const lv = window.FHAchievements ? window.FHAchievements.level() : null;
    const bd = window.FHAchievements ? window.FHAchievements.badges() : [];
    const hist = window.FHAchievements ? window.FHAchievements.history(3) : [];
    const earned = bd.filter((b) => b.earned).length;
    const readCount = window.FHStore.reading ? window.FHStore.reading().length : 0;
    let pickCount = 0;
    try { pickCount = (JSON.parse(localStorage.getItem('fh_saved_articles') || '[]') || []).length; } catch (e) {}
    const savedCount = readCount + pickCount;

    const catName = (c) => {
      const cat = ((window.FHLearnContent && window.FHLearnContent.categories) || []).filter((x) => x.id === c)[0];
      return cat ? cat.title : c;
    };

    container.innerHTML = `
      <div class="calc-card">
        <div class="calc-header">
          <div class="calc-title-group">
            <button type="button" id="ayBack" class="back-btn" aria-label="Back">${BACK}</button>
            <h2 class="calc-title">About you</h2>
          </div>
          <button type="button" id="ayEdit" class="ay-edit">Edit</button>
        </div>

        <div class="profile-hero" style="--lv:${lv ? lv.color : 'var(--accent)'};">
          <div class="ph-avatar">${initials(p.name)}</div>
          <div class="ph-body">
            <div class="ph-name">${p.name ? p.name : 'Your profile'}</div>
            <div class="ph-sub">
              ${lv ? `<span class="ph-level">${lv.label}</span>` : ''}
              ${st.done ? `<span class="ph-dot">·</span> ${st.done} quiz${st.done === 1 ? '' : 'zes'}${st.pct ? ' · ' + st.pct + '%' : ''}` : '<span class="ph-dot">·</span> no quiz yet'}
            </div>
          </div>
        </div>

        <div class="profile-actions">
          <button type="button" class="pa-btn primary" id="ayStartQuiz">Start quiz</button>
          <button type="button" class="pa-btn" id="aySaved">Saved (${savedCount})</button>
        </div>

        <div class="learn-profile">
          <div class="lp-row"><span>Lessons read</span><strong>${st.read} of ${st.articles}</strong></div>
          ${st.streak > 1 ? `<div class="lp-row"><span>Reading streak</span><strong>${st.streak} days</strong></div>` : ''}
          ${st.best && st.done > 1 ? `<div class="lp-row"><span>Strongest</span><strong>${catName(st.best.cat)} · ${st.best.score}/${st.best.max}</strong></div>` : ''}
          ${st.weakest && st.done > 1 && st.weakest.pct < 70 ? `<div class="lp-row warn"><span>Needs work</span><strong>${catName(st.weakest.cat)} · ${st.weakest.score}/${st.weakest.max}</strong></div>` : ''}
          ${st.weakest && st.done > 1 && st.weakest.pct < 70 && typeof onOpenCategory === 'function' ? `<button type="button" id="ayWeak" class="secondary-btn full-width" style="margin-top:10px;">Revise ${catName(st.weakest.cat)}</button>` : ''}
        </div>

        ${bd.length ? `
          <div class="bd-head">Badges · ${earned} of ${bd.length}</div>
          <div class="bd-grid">
            ${bd.map((b) => `
              <div class="bd ${b.earned ? 'on' : ''}" title="${b.desc}">
                <span class="bd-dot">${b.earned ? '✓' : '·'}</span>
                <span class="bd-title">${b.title}</span>
              </div>
            `).join('')}
          </div>
        ` : ''}

        ${hist.length ? `
          <div class="bd-head">Recent quizzes</div>
          ${hist.map((x) => `
            <button type="button" class="hist-row" data-article="${x.id}">
              <span class="hist-title">${x.title.length > 34 ? x.title.slice(0, 32) + '…' : x.title}</span>
              <span class="hist-score">${x.score}/${x.total}</span>
            </button>
          `).join('')}
        ` : ''}

        <div class="about-links">
          <button type="button" class="pa-btn" id="aySettings">Settings</button>
          <button type="button" class="pa-btn" id="ayPrivacy">Privacy &amp; disclaimer</button>
          <button type="button" class="pa-btn" id="ayShare">Share app</button>
        </div>

        <div class="rate-note" style="margin-top:12px;">Everything stays on this phone — no login, no server.</div>
      </div>
    `;

    container.querySelector('#ayBack').addEventListener('click', onBack);
    container.querySelector('#ayEdit').addEventListener('click', onEditProfile);
    container.querySelector('#ayStartQuiz').addEventListener('click', onStartQuiz);
    container.querySelector('#aySaved').addEventListener('click', onSavedArticles);

    const setBtn = container.querySelector('#aySettings');
    if (setBtn) setBtn.addEventListener('click', () => { if (typeof onOpenSettings === 'function') onOpenSettings(); });

    const privBtn = container.querySelector('#ayPrivacy');
    if (privBtn) privBtn.addEventListener('click', () => { if (typeof onOpenPrivacy === 'function') onOpenPrivacy(); });

    const shareBtn = container.querySelector('#ayShare');
    if (shareBtn) shareBtn.addEventListener('click', async () => {
      const url = location.origin + location.pathname;
      try {
        if (navigator.share) await navigator.share({ title: 'HISU', text: 'Personal finance app', url });
        else { await navigator.clipboard.writeText(url); if (typeof onNotify === 'function') onNotify('Link copied'); }
      } catch (e) {}
    });

    const weakBtn = container.querySelector('#ayWeak');
    if (weakBtn && st.weakest) weakBtn.addEventListener('click', () => onOpenCategory(st.weakest.cat));

    container.querySelectorAll('[data-article]').forEach((el) => {
      el.addEventListener('click', () => onOpenArticle(el.dataset.article));
    });
  }

  return { render };
})();
