/* js/ui/ui-quiz-hub.js — all quizzes in one place */
window.FHUIQuizHub = (() => {
  const BACK = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`;

  function render(container, opts) {
    const { onBack, onOpenArticle } = opts;
    const content = window.FHLearnContent || { categories: [], articles: [] };
    const qd = window.FHQuizData || {};
    const scores = window.FHQuiz ? window.FHQuiz.scores() : {};
    const arts = content.articles.filter((a) => qd[a.id]);

    const done = Object.keys(scores).filter((id) => qd[id]).length;
    const points = Object.keys(scores).reduce((s, k) => s + (scores[k] ? scores[k].score : 0), 0);
    const max = Object.keys(scores).reduce((s, k) => s + (scores[k] ? scores[k].total : 0), 0);
    const pct = max ? Math.round((points / max) * 100) : 0;

    const groups = content.categories
      .map((c) => ({ cat: c, list: arts.filter((a) => a.category === c.id) }))
      .filter((g) => g.list.length);

    const nextUp = arts.filter((a) => !scores[a.id])[0] || arts[0];

    container.innerHTML = `
      <div class="calc-card">
        <div class="calc-header">
          <div class="calc-title-group">
            <button type="button" id="qhBack" class="back-btn" aria-label="Back">${BACK}</button>
            <h2 class="calc-title">Quizzes</h2>
          </div>
        </div>

        <div class="qh-hero">
          <div class="qh-row">
            <span class="qh-big">${done}<span class="qh-of">/${arts.length}</span></span>
            <span class="qh-label">quizzes done</span>
          </div>
          <div class="qh-bar"><span style="width:${arts.length ? (done / arts.length) * 100 : 0}%"></span></div>
          <div class="qh-sub">${max ? pct + '% correct overall' : 'Answer 3 questions per article'}</div>
        </div>

        ${nextUp ? `<button type="button" id="qhNext" class="secondary-btn full-width" style="margin-bottom:12px;">${done ? 'Continue' : 'Start'}: ${nextUp.title.length > 34 ? nextUp.title.slice(0, 32) + '…' : nextUp.title}</button>` : ''}

        ${groups.map((g) => `
          <div class="qh-group">
            <div class="qh-group-head">${g.cat.title} · ${g.list.filter((a) => scores[a.id]).length}/${g.list.length}</div>
            ${g.list.map((a) => {
              const s = scores[a.id];
              return `
                <button type="button" class="qh-row-item" data-article="${a.id}">
                  <span class="qh-item-main">
                    <span class="qh-item-title">${a.title}</span>
                    <span class="qh-item-meta">${qd[a.id].length} questions · ${a.instrument}</span>
                  </span>
                  <span class="qh-score ${s ? (s.score === s.total ? 'perfect' : (s.score / s.total >= 0.5 ? 'ok' : 'low')) : ''}">${s ? s.score + '/' + s.total : 'Start'}</span>
                </button>
              `;
            }).join('')}
          </div>
        `).join('')}

        <div class="rate-note">Quizzes are facts about each instrument — not advice. Your best score is kept.</div>
      </div>
    `;

    container.querySelector('#qhBack').addEventListener('click', onBack);
    container.querySelectorAll('[data-article]').forEach((el) => {
      el.addEventListener('click', () => onOpenArticle(el.dataset.article, true));
    });
    const nb = container.querySelector('#qhNext');
    if (nb && nextUp) nb.addEventListener('click', () => onOpenArticle(nextUp.id, true));
  }

  return { render };
})();
