/* js/ui/ui-quiz-hub.js — all quizzes in one place (independent quizzes) */
window.FHUIQuizHub = (() => {
  const BACK = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function render(container, opts) {
    const { onBack, onOpenQuiz } = opts || {};
    const list = Array.isArray(window.FHQuizList) ? window.FHQuizList : [];
    const scores = window.FHQuiz ? window.FHQuiz.scores() : {};

    const done = list.filter((q) => scores[q.id]).length;
    const points = list.reduce((s, q) => s + (scores[q.id] ? scores[q.id].score : 0), 0);
    const max = list.reduce((s, q) => s + (scores[q.id] ? scores[q.id].total : 0), 0);
    const pct = max ? Math.round((points / max) * 100) : 0;

    const labels = [];
    list.forEach((q) => { const l = q.label || 'Other'; if (labels.indexOf(l) === -1) labels.push(l); });
    const groups = labels.map((l) => ({ label: l, items: list.filter((q) => (q.label || 'Other') === l) }));
    const nextUp = list.filter((q) => !scores[q.id])[0] || list[0];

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
            <span class="qh-big">${done}<span class="qh-of">/${list.length}</span></span>
            <span class="qh-label">quizzes done</span>
          </div>
          <div class="qh-bar"><span style="width:${list.length ? (done / list.length) * 100 : 0}%"></span></div>
          <div class="qh-sub">${max ? pct + '% correct overall' : 'Har quiz me 3 sawal'}</div>
        </div>

        ${nextUp ? `<button type="button" id="qhNext" class="secondary-btn full-width" style="margin-bottom:12px;">${done ? 'Continue' : 'Start'}: ${esc(nextUp.title.length > 34 ? nextUp.title.slice(0, 32) + '…' : nextUp.title)}</button>` : ''}

        ${groups.map((g) => `
          <div class="qh-group">
            <div class="qh-group-head">${esc(g.label)} · ${g.items.filter((q) => scores[q.id]).length}/${g.items.length}</div>
            ${g.items.map((q) => {
              const s = scores[q.id];
              return `
                <button type="button" class="qh-row-item" data-quiz="${esc(q.id)}">
                  <span class="qh-item-main">
                    <span class="qh-item-title">${esc(q.title)}</span>
                    <span class="qh-item-meta">${q.questions.length} questions</span>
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
    container.querySelectorAll('[data-quiz]').forEach((el) => {
      el.addEventListener('click', () => onOpenQuiz && onOpenQuiz(el.dataset.quiz));
    });
    const nb = container.querySelector('#qhNext');
    if (nb && nextUp) nb.addEventListener('click', () => onOpenQuiz && onOpenQuiz(nextUp.id));
  }

  return { render };
})();
