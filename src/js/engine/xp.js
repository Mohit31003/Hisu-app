/* js/engine/xp.js — quiz XP aur levels (sirf quiz se, lessons se nahi) */
window.FHXP = (() => {
  const PER_CORRECT = 10;

  const LEVELS = [
    { n: 1, title: 'Shuruaat', min: 0 },
    { n: 2, title: 'Padhaku', min: 100 },
    { n: 3, title: 'Smart Saver', min: 250 },
    { n: 4, title: 'Paisa Pro', min: 500 },
    { n: 5, title: 'Hisaab Guru', min: 900 }
  ];

  function scores() {
    try { return (window.FHStore && window.FHStore.quizScores) ? window.FHStore.quizScores() : {}; }
    catch (e) { return {}; }
  }

  // XP = sahi jawabon ka jod x 10 (har quiz ka best score)
  function xp() {
    const s = scores();
    let correct = 0;
    Object.keys(s).forEach((k) => { correct += (Number(s[k] && s[k].score) || 0); });
    return correct * PER_CORRECT;
  }

  function level() {
    const cur = xp();
    let now = LEVELS[0];
    LEVELS.forEach((l) => { if (cur >= l.min) now = l; });
    const next = LEVELS.filter((l) => l.min > cur)[0] || null;
    const span = next ? (next.min - now.min) : 1;
    const done = next ? (cur - now.min) : 1;
    return {
      n: now.n,
      title: now.title,
      xp: cur,
      next: next ? { n: next.n, title: next.title, min: next.min, need: next.min - cur } : null,
      pct: next ? Math.min(100, Math.round((done / span) * 100)) : 100,
      progressTxt: next ? (cur - now.min) + ' / ' + (next.min - now.min) + ' XP to Level ' + next.n : 'Top level'
    };
  }

  function doneCount() {
    const s = scores();
    return Object.keys(s).length;
  }

  return { xp, level, levels: () => LEVELS.slice(), doneCount, PER_CORRECT };
})();
