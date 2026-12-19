/* js/ui/ui-about-you.js — profile dashboard (edit form alag page me) */
window.FHUIAboutYou = (() => {
  const BACK = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`;

  function initials(name) {
    const n = (name || '').trim();
    if (!n) return 'H';
    return n.split(/\s+/).slice(0, 2).map((x) => x[0].toUpperCase()).join('');
  }

  function render(container, opts) {
    const { onBack, onEditProfile, onStartQuiz, onSavedArticles, onOpenCategory, onOpenArticle,
      onOpenSettings, onOpenLearning, onOpenFavourites, onOpenPrivacy, onOpenBadges, onNotify } = opts;
    const p = window.FHStore.profile();
    const st = window.FHQuiz && window.FHQuiz.stats ? window.FHQuiz.stats() : { read: 0, articles: 0, done: 0, pct: 0, streak: 0, best: null, weakest: null };
    const lv = window.FHAchievements ? window.FHAchievements.level() : null;
    const bd = window.FHAchievements ? window.FHAchievements.badges() : [];
    const hist = window.FHAchievements ? window.FHAchievements.history(3) : [];
    const earned = bd.filter((b) => b.earned).length;
    const readMapObj = window.FHStore.readMap ? window.FHStore.readMap() : {};
    const readCount = Object.keys(readMapObj).length;
    const totalLessons = ((window.FHLearnContent || { articles: [] }).articles || []).length || 60;
    let pickCount = 0;
    try { pickCount = (JSON.parse(localStorage.getItem('fh_saved_articles') || '[]') || []).length; } catch (e) {}
    const savedCount = pickCount;   // sirf save kiye hue blog posts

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
            <div class="ph-quote">Small steps, every single day.</div>
          </div>
        </div>

        <div class="ay-stats">
          <div class="ay-stat"><div class="ay-stat-v">${readCount}</div><div class="ay-stat-l">Lessons</div></div>
          <div class="ay-stat"><div class="ay-stat-v">${st.done}</div><div class="ay-stat-l">Quizzes</div></div>
          <div class="ay-stat"><div class="ay-stat-v">${earned}</div><div class="ay-stat-l">Badges</div></div>
        </div>

        <button type="button" class="ay-row" id="aySaved">
          <span class="ay-ic">🔖</span>
          <span class="ay-main"><span class="ay-title">Saved</span><span class="ay-sub">${savedCount} saved article${savedCount === 1 ? '' : 's'}</span></span>
          <span class="ay-arrow">›</span>
        </button>

        <button type="button" class="ay-row" id="ayFav">
          <span class="ay-ic">⭐</span>
          <span class="ay-main"><span class="ay-title">Favourite tools</span><span class="ay-sub">Your starred calculators</span></span>
          <span class="ay-arrow">›</span>
        </button>

        <button type="button" class="ay-row" id="ayLearn">
          <span class="ay-ic">📚</span>
          <span class="ay-main">
            <span class="ay-title">Learning</span>
            <span class="ay-sub">${readCount} of ${totalLessons} lessons</span>
            <span class="ay-bar"><i style="width:${totalLessons ? Math.round((readCount / totalLessons) * 100) : 0}%"></i></span>
          </span>
          <span class="ay-arrow">›</span>
        </button>

        <button type="button" class="ay-row" id="ayBadges">
          <span class="ay-ic">🏅</span>
          <span class="ay-main"><span class="ay-title">Badges</span><span class="ay-sub">${earned} of ${bd.length} earned</span></span>
          <span class="ay-arrow">›</span>
        </button>

        <button type="button" class="ay-row" id="ayQuiz">
          <span class="ay-ic">📝</span>
          <span class="ay-main"><span class="ay-title">Quiz</span><span class="ay-sub">${st.done ? st.done + ' done' + (st.pct ? ' · ' + st.pct + '%' : '') : 'Start your first quiz'}</span></span>
          <span class="ay-arrow">›</span>
        </button>

        <div class="ay-section">Settings</div>
        <button type="button" class="ay-row" id="aySettings">
          <span class="ay-ic">⚙️</span>
          <span class="ay-main"><span class="ay-title">Settings</span><span class="ay-sub">Dark mode, data and backup</span></span>
          <span class="ay-arrow">›</span>
        </button>
        <button type="button" class="ay-row" id="ayPrivacy">
          <span class="ay-ic">🛡️</span>
          <span class="ay-main"><span class="ay-title">Privacy policy</span><span class="ay-sub">How your data is handled</span></span>
          <span class="ay-arrow">›</span>
        </button>
        <button type="button" class="ay-row" id="ayShare">
          <span class="ay-ic">↗</span>
          <span class="ay-main"><span class="ay-title">Share app</span><span class="ay-sub">Send HISU to a friend</span></span>
          <span class="ay-arrow">›</span>
        </button>

        <p class="ay-footer">HISU by Fixbit Studio</p>
      </div>
    `;

    container.querySelector('#ayBack').addEventListener('click', onBack);
    container.querySelector('#ayEdit').addEventListener('click', onEditProfile);
    const sq = container.querySelector('#ayStartQuiz');
    if (sq) sq.addEventListener('click', onStartQuiz);
    container.querySelector('#aySaved').addEventListener('click', onSavedArticles);

    const favBtn = container.querySelector('#ayFav');
    if (favBtn) favBtn.addEventListener('click', () => { if (typeof onOpenFavourites === 'function') onOpenFavourites(); });

    const learnBtn = container.querySelector('#ayLearn');
    if (learnBtn) learnBtn.addEventListener('click', () => { if (typeof onOpenLearning === 'function') onOpenLearning(); });

    const badgesBtn = container.querySelector('#ayBadges');
    if (badgesBtn) badgesBtn.addEventListener('click', () => { if (typeof onOpenBadges === 'function') onOpenBadges(); });

    const quizBtn = container.querySelector('#ayQuiz');
    if (quizBtn) quizBtn.addEventListener('click', () => { if (typeof onStartQuiz === 'function') onStartQuiz(); });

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

  const BADGE_ICON = {
    'first-quiz': '🎯', perfect: '💯', 'five-quizzes': '🔥',
    'reader-10': '📖', 'reader-25': '📚', 'streak-3': '📅',
    'savings-strong': '💰', 'tax-strong': '🧾',
    'all-quizzes': '🏆', 'expert-level': '🎓'
  };

  function badges(container, opts) {
    const o = opts || {};
    const bd = window.FHAchievements ? window.FHAchievements.badges() : [];
    const earned = bd.filter((b) => b.earned).length;
    const pct = bd.length ? Math.round((earned / bd.length) * 100) : 0;
    const lv = window.FHAchievements ? window.FHAchievements.level() : null;

    container.innerHTML = `
      <div class="calc-card">
        <div class="calc-header">
          <div class="calc-title-group">
            <button type="button" id="bdBack" class="back-btn" aria-label="Back">${BACK}</button>
            <h2 class="calc-title">Badges</h2>
          </div>
          <span class="bd-count">${earned} of ${bd.length}</span>
        </div>

        <div class="bd-hero">
          <div class="bd-hero-top">
            <span class="bd-hero-num">${earned}<span>/${bd.length}</span></span>
            <span class="bd-hero-lv">${earned} of ${bd.length} unlocked</span>
          </div>
          <div class="bd-hero-bar"><i style="width:${pct}%"></i></div>
          <div class="bd-hero-sub">${earned ? pct + '% complete - keep going' : 'Finish your first quiz to unlock a badge'}</div>
        </div>

        <div class="bd-cards">
          ${bd.map((b) => `
            <div class="bd-card ${b.earned ? 'on' : ''}">
              <div class="bd-card-ic">${b.earned ? (BADGE_ICON[b.id] || '🏅') : '🔒'}</div>
              <div class="bd-card-body">
                <div class="bd-card-title">${b.title}</div>
                <div class="bd-card-desc">${b.desc || ''}</div>
              </div>
              ${b.earned ? '<span class="bd-card-tick">✓</span>' : ''}
            </div>`).join('')}
        </div>

        <p class="ay-footer">HISU by Fixbit Studio</p>
      </div>`;

    const back = container.querySelector('#bdBack');
    if (back) back.addEventListener('click', () => { if (typeof o.onBack === 'function') o.onBack(); });
  }

  return { render, badges };
})();
