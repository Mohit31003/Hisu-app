/* js/engine/quiz.js — article quizzes */
window.FHQuiz = (() => {
  function list() { return Array.isArray(window.FHQuizList) ? window.FHQuizList : []; }
  function find(id) { return list().filter((q) => q.id === id)[0] || null; }
  function all() {
    const m = {};
    list().forEach((q) => { if (q && q.id && Array.isArray(q.questions)) m[q.id] = q.questions; });
    if (!Object.keys(m).length) return window.FHQuizData || {};
    return m;
  }
  function has(articleId) { return Array.isArray(all()[articleId]) && all()[articleId].length > 0; }
  function get(articleId) { return has(articleId) ? all()[articleId] : []; }
  function scores() { return window.FHStore.quizScores ? window.FHStore.quizScores() : {}; }
  function scoreFor(articleId) { return scores()[articleId] || null; }
  function save(articleId, score, total) {
    return window.FHStore.saveQuiz ? window.FHStore.saveQuiz(articleId, score, total) : null;
  }
  function count() { return Object.keys(all()).length; }
  function stats() {
    const sc = scores();
    const arts = (window.FHLearnContent && window.FHLearnContent.articles) || [];
    const byCat = {};
    let done = 0, points = 0, max = 0;

    Object.keys(sc).forEach((id) => {
      const qz = find(id);
      const a = arts.filter((x) => x.id === id)[0] || (qz ? { category: qz.label || 'other' } : null);
      if (!a) return;
      const s = sc[id];
      done += 1;
      points += s.score;
      max += s.total;
      const c = (qz && qz.label) || a.category || 'other';
      byCat[c] = byCat[c] || { score: 0, max: 0, n: 0 };
      byCat[c].score += s.score;
      byCat[c].max += s.total;
      byCat[c].n += 1;
    });

    let best = null, weakest = null;
    Object.keys(byCat).forEach((c) => {
      const v = byCat[c];
      const pct = v.max ? (v.score / v.max) * 100 : 0;
      const row = { cat: c, pct, score: v.score, max: v.max, n: v.n };
      if (!best || pct > best.pct) best = row;
      if (!weakest || pct < weakest.pct) weakest = row;
    });

    return {
      done,
      points,
      max,
      pct: max ? Math.round((points / max) * 100) : 0,
      byCat,
      best,
      weakest,
      read: Object.keys(window.FHStore.readMap ? window.FHStore.readMap() : {}).length,
      articles: arts.length,
      streak: (window.FHStore.streak ? window.FHStore.streak().count : 0)
    };
  }

  return { has, get, scores, scoreFor, save, count, stats };
})();
