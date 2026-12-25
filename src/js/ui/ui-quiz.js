/* js/ui/ui-quiz.js — quiz flow: ek question, answer ke baad agla apne aap */
window.FHUIQuiz = (() => {
  const BACK = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function quizList() {
    const list = Array.isArray(window.FHQuizList) ? window.FHQuizList : [];
    return list.filter((q) => q && q.id && Array.isArray(q.questions) && q.questions.length)
      .map((q) => ({ id: q.id, title: q.title || q.id, label: q.label || '', cat: q.cat || '', questions: q.questions }));
  }

  function pickQuiz() {
    const list = quizList();
    if (!list.length) return null;
    const scores = window.FHQuiz ? window.FHQuiz.scores() : {};
    return list.filter((x) => !scores[x.id])[0] || list[0];
  }

  // ---------- quiz home: level card + category boxes ----------
  function home(container, opts) {
    const o = opts || {};
    const list = quizList();
    const cats = Array.isArray(window.FHQuizCats) ? window.FHQuizCats : [];
    const scores = window.FHQuiz ? window.FHQuiz.scores() : {};
    const lv = window.FHXP ? window.FHXP.level() : { n: 1, title: 'Shuruaat', xp: 0, pct: 0, progressTxt: '', next: null };
    const doneIds = Object.keys(scores);

    container.innerHTML = `
      <div class="qz-home">
        <div class="qz-head">
          <button type="button" id="qzHomeBack" class="qz-head-back" aria-label="Back">${BACK}</button>
          <div>
            <h1 class="qz-head-title">Quiz</h1>
            <p class="qz-head-sub">Apna paisa gyaan test karo.</p>
          </div>
        </div>

        <div class="qz-level">
          <div class="qz-level-top">
            <div class="qz-level-left">
              <span class="qz-level-ic">🏅</span>
              <div>
                <div class="qz-level-n">Level ${lv.n}</div>
                <div class="qz-level-t">${esc(lv.title)}</div>
              </div>
            </div>
            <span class="qz-xp">⚡ ${lv.xp} XP</span>
          </div>
          <div class="qz-level-bar"><span style="width:${lv.pct}%"></span></div>
          <div class="qz-level-foot">
            <span>${esc(lv.progressTxt)}</span>
            <strong>${lv.pct}%</strong>
          </div>
        </div>

        <div class="qz-cat-head">
          <span class="qz-cat-title">Quiz Categories</span>
        </div>
        <div class="qz-grid">
          ${cats.map((c) => `
            <button type="button" class="qz-box" data-cat="${esc(c.id)}">
              <span class="qz-box-ic" style="background:${c.color}1a;color:${c.color}">${esc(c.emoji || '📘')}</span>
              <span class="qz-box-name">${esc(c.title)}</span>
            </button>`).join('')}
        </div>
      </div>
    `;

    const back = container.querySelector('#qzHomeBack');
    if (back && o.onBack) back.addEventListener('click', o.onBack);

    container.querySelectorAll('[data-cat]').forEach((el) => {
      el.addEventListener('click', () => {
        const catId = el.dataset.cat;
        if (!list.some((q) => q.cat === catId)) return;
        // poori category ek saath — saare quiz ek hi run me
        if (o.onOpenCat) o.onOpenCat(catId);
      });
    });
  }

  // ek run banao: category ke saare quiz ek saath, ya ek hi quiz
  function buildRun(o) {
    const list = quizList();
    const scores = window.FHQuiz ? window.FHQuiz.scores() : {};
    let quizzes = [];

    if (o.catId) {
      const inCat = list.filter((q) => q.cat === o.catId);
      // pending pehle, phir jo ho chuke
      quizzes = inCat.filter((q) => !scores[q.id]).concat(inCat.filter((q) => scores[q.id]));
      if (!quizzes.length) quizzes = inCat;
    } else if (o.quizId) {
      quizzes = list.filter((q) => q.id === o.quizId);
    } else {
      const one = pickQuiz();
      quizzes = one ? [one] : [];
    }
    if (!quizzes.length) return null;

    const cats = Array.isArray(window.FHQuizCats) ? window.FHQuizCats : [];
    const cat = cats.filter((c) => c.id === quizzes[0].cat)[0] || null;
    const label = (cat && cat.title) || quizzes[0].label || 'QUIZ';

    const questions = [];
    quizzes.forEach((qz) => {
      qz.questions.forEach((qq) => {
        questions.push({ quizId: qz.id, q: qq.q, options: qq.options, a: qq.a, why: qq.why || '' });
      });
    });

    return { label, quizzes, questions };
  }

  function render(container, opts) {
    const o = opts || {};
    const run = buildRun(o);

    if (!run || !run.questions.length) {
      container.innerHTML = `
        <div class="calc-card">
          <div class="calc-header">
            <div class="calc-title-group">
              <button type="button" id="qzBack" class="back-btn" aria-label="Back">${BACK}</button>
              <h2 class="calc-title">Quiz</h2>
            </div>
          </div>
          <div class="empty-state"><div class="empty-title">No quiz yet</div></div>
        </div>`;
      const b = container.querySelector('#qzBack');
      if (b && o.onBack) b.addEventListener('click', o.onBack);
      return;
    }

    const qs = run.questions;
    const total = qs.length;
    let idx = 0;
    let correct = 0;
    let locked = false;
    const perQuiz = {};   // quizId -> sahi jawab

    function paintQuestion() {
      const q = qs[idx];
      container.innerHTML = `
        <div class="qz-wrap">
          <div class="qz-top">
            <button type="button" id="qzBack" class="back-btn" aria-label="Back">${BACK}</button>
            <div class="qz-top-main">
              <div class="qz-kicker">${esc(String(run.label).toUpperCase())}</div>
            </div>
          </div>

          <div class="qz-dots">
            ${qs.map((_, di) => `<span class="qz-dot ${di < idx ? 'done' : ''} ${di === idx ? 'now' : ''}"></span>`).join('')}
          </div>

          <div class="qz-card">
            <div class="qz-q-row">
              <span class="qz-q-emoji">${['🤔', '💡', '🎯', '🧠', '📊'][idx % 5]}</span>
              <div class="qz-q">${esc(q.q)}</div>
            </div>
            <div class="qz-opts">
              ${q.options.map((op, oi) => `<button type="button" class="qz-opt" data-o="${oi}"><span class="qz-opt-let">${'ABCD'[oi] || (oi + 1)}</span><span class="qz-opt-txt">${esc(op)}</span></button>`).join('')}
            </div>
            <div class="qz-why" hidden>${esc(q.why || '')}</div>
            <div class="qz-next" hidden><button type="button" id="qzNext" class="qz-next-btn">Next →</button></div>
          </div>
        </div>`;

      const back = container.querySelector('#qzBack');
      if (back && o.onBack) back.addEventListener('click', o.onBack);

      container.querySelectorAll('.qz-opt').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (locked) return;
          locked = true;
          const oi = Number(btn.dataset.o);
          const right = oi === q.a;

          container.querySelectorAll('.qz-opt').forEach((b2, bi) => {
            b2.classList.add('locked');
            if (bi === q.a) b2.classList.add('right');
            else if (bi === oi) b2.classList.add('wrong');
          });

          const why = container.querySelector('.qz-why');
          if (why) { why.hidden = false; why.classList.add(right ? 'ok' : 'bad'); }

          if (right) {
            correct += 1;
            perQuiz[q.quizId] = (perQuiz[q.quizId] || 0) + 1;
          }

          // agla sawal apne aap — poore category me lagataar
          setTimeout(() => {
            if (idx + 1 >= total) { paintResult(); return; }
            idx += 1;
            locked = false;
            paintQuestion();
            window.scrollTo(0, 0);
          }, right ? 900 : 1500);
        });
      });
    }

    function paintResult() {
      const pct = Math.round((correct / total) * 100);
      // har quiz ka score save karo
      if (window.FHQuiz) {
        run.quizzes.forEach((qz) => {
          window.FHQuiz.save(qz.id, perQuiz[qz.id] || 0, qz.questions.length);
        });
      }
      if (window.FHBadgeToast) setTimeout(() => window.FHBadgeToast.check(), 400);

      container.innerHTML = `
        <div class="qz-wrap">
          <div class="qz-top">
            <button type="button" id="qzBack" class="back-btn" aria-label="Back">${BACK}</button>
            <div class="qz-top-main">
              <div class="qz-kicker">${esc(String(run.label).toUpperCase())} · POORA</div>
            </div>
          </div>

          <div class="qz-result">
            <div class="qz-result-emoji">${pct === 100 ? '🏆' : (pct >= 50 ? '🎉' : '💪')}</div>
            <div class="qz-score">${correct}<span>/${total}</span></div>
            <div class="qz-score-lbl">${pct === 100 ? 'Perfect — sab sahi!' : (pct >= 50 ? 'Achha kiya!' : 'Ek baar phir try karo')}</div>
            <div class="qz-result-bar"><span style="width:${pct}%"></span></div>
            <div class="qz-result-btns">
              <button type="button" class="secondary-btn full-width" id="qzAgain">Phir se karo</button>
              <button type="button" class="secondary-btn full-width" id="qzDone" style="margin-top:8px;">Ho gaya</button>
            </div>
          </div>
        </div>`;

      const back = container.querySelector('#qzBack');
      if (back && o.onBack) back.addEventListener('click', o.onBack);
      const again = container.querySelector('#qzAgain');
      if (again) again.addEventListener('click', () => {
        idx = 0; correct = 0; locked = false;
        Object.keys(perQuiz).forEach((k) => { delete perQuiz[k]; });
        paintQuestion();
      });
      const done = container.querySelector('#qzDone');
      if (done && o.onBack) done.addEventListener('click', o.onBack);
    }

    paintQuestion();
  }

  return { home, render };
})();
