/* js/engine/achievements.js — levels, badges and history (all local) */
window.FHAchievements = (() => {
  const LEVELS = [
    { id: 'beginner', label: 'Beginner', min: 0, color: '#0f766e' },
    { id: 'learner', label: 'Learner', min: 5, color: '#2563eb' },
    { id: 'confident', label: 'Confident', min: 15, color: '#4f46e5' },
    { id: 'expert', label: 'Expert', min: 30, color: '#6d28d9' }
  ];

  function stats() {
    return window.FHQuiz && window.FHQuiz.stats
      ? window.FHQuiz.stats()
      : { done: 0, pct: 0, read: 0, articles: 0, streak: 0, byCat: {}, best: null, weakest: null };
  }

  function level() {
    const s = stats();
    let cur = LEVELS[0];
    LEVELS.forEach((l) => { if (s.done >= l.min) cur = l; });
    const next = LEVELS.filter((l) => l.min > s.done)[0] || null;
    return {
      id: cur.id,
      label: cur.label,
      color: cur.color,
      done: s.done,
      pct: s.pct,
      next: next ? { label: next.label, need: next.min - s.done } : null
    };
  }

  function catPct(cat) {
    const s = stats();
    const v = s.byCat && s.byCat[cat];
    if (!v || !v.max) return null;
    return (v.score / v.max) * 100;
  }

  function badges() {
    const s = stats();
    const scores = window.FHQuiz ? window.FHQuiz.scores() : {};
    const list = Object.keys(scores).map((id) => scores[id]);
    const perfects = list.filter((x) => x.score === x.total && x.total >= 3).length;
    const articles = (window.FHLearnContent && window.FHLearnContent.articles) || [];
    const quizArticles = window.FHQuizData ? Object.keys(window.FHQuizData).length : 0;

    const out = [
      { id: 'first-quiz', title: 'First step', desc: 'Finish your first quiz', earned: s.done >= 1 },
      { id: 'perfect', title: 'Perfect score', desc: 'Get every answer right', earned: perfects >= 1 },
      { id: 'five-quizzes', title: 'Getting serious', desc: 'Finish 5 quizzes', earned: s.done >= 5 },
      { id: 'reader-10', title: 'Ten read', desc: 'Read 10 articles', earned: s.read >= 10 },
      { id: 'reader-25', title: 'Halfway', desc: 'Read 25 articles', earned: s.read >= 25 },
      { id: 'streak-3', title: 'Three in a row', desc: 'Read on 3 days running', earned: s.streak >= 3 },
      { id: 'savings-strong', title: 'Savings sharp', desc: '80%+ across savings quizzes', earned: (catPct('savings') || 0) >= 80 && (s.byCat.savings || {}).n >= 2 },
      { id: 'tax-strong', title: 'Tax sorted', desc: '80%+ across tax quizzes', earned: (catPct('tax') || 0) >= 80 && (s.byCat.tax || {}).n >= 2 },
      { id: 'all-quizzes', title: 'Completionist', desc: 'Finish every quiz', earned: quizArticles > 0 && s.done >= quizArticles },
      { id: 'expert-level', title: 'Expert', desc: 'Reach Expert level', earned: s.done >= 30 }
    ];

    out.forEach((b) => {
      if (b.id === 'savings-strong' || b.id === 'tax-strong') {
        const cat = b.id === 'savings-strong' ? 'savings' : 'tax';
        b.earned = (catPct(cat) || 0) >= 80 && ((s.byCat[cat] || {}).n || 0) >= 2;
      }
    });

    return out;
  }

  function earnedCount() {
    return badges().filter((b) => b.earned).length;
  }

  function history(limit) {
    const scores = window.FHQuiz ? window.FHQuiz.scores() : {};
    const articles = (window.FHLearnContent && window.FHLearnContent.articles) || [];
    return Object.keys(scores)
      .map((id) => {
        const a = articles.filter((x) => x.id === id)[0];
        return {
          id,
          title: a ? a.title : id,
          score: scores[id].score,
          total: scores[id].total,
          at: scores[id].at || 0
        };
      })
      .sort((a, b) => b.at - a.at)
      .slice(0, limit || 5);
  }

  return { LEVELS, level, badges, earnedCount, history, catPct };
})();
