/* js/engine/insights.js — on-device insight engine (no network, no AI API) */
window.FHInsights = (() => {
  const money = (v) => (window.FHFormat ? window.FHFormat.money(v) : '₹' + Math.round(v).toLocaleString('en-IN'));
  const months = (a, b) => Math.max(0, Math.round((b - a) / (1000 * 60 * 60 * 24 * 30.4)));

  function safe(fn, fallback) {
    try { return fn(); } catch (e) { return fallback; }
  }

  function build(now) {
    const today = now || new Date();
    const out = [];

    const profile = safe(() => window.FHStore.profile(), {}) || {};
    const holdings = safe(() => window.FHStore.instruments(), []) || [];
    const liabilities = safe(() => window.FHStore.liabilities(), []) || [];
    const goals = safe(() => window.FHStore.goals(), []) || [];
    const budget = safe(() => window.FHBudget.totals(today), null);
    const nw = safe(() => window.FHNetWorth.compute(holdings, liabilities), null);
    const summary = safe(() => window.FHInstruments.summary(holdings, today), { invested: 0, currentValue: 0 });
    const reading = safe(() => window.FHStore.reading(), []) || [];
    const quizzes = safe(() => window.FHStore.quizScores(), {}) || {};
    const articles = (window.FHLearnContent && window.FHLearnContent.articles) || [];
    const banks = (window.FHBankRates && window.FHBankRates.banks) || [];

    // budget lines hain to wahi, warna profile ke numbers
    const hasBudget = !!(budget && budget.manualIncome > 0);
    const income = hasBudget ? budget.income : (Number(profile.income) || (budget ? budget.income : 0));
    const expense = hasBudget ? budget.expense : (Number(profile.expense) || (budget ? budget.expense : 0));
    const monthlyNeed = expense > 0 ? expense : 0;

    // ---------- 1. kuch bhi nahi daala ----------
    if (!holdings.length && !goals.length && !income && !liabilities.length) {
      out.push({
        id: 'start', tone: 'info', pri: 100,
        title: 'Apna pehla step lo',
        body: 'Income, expenses aur ek goal daalo — uske baad app aapko aapke hi numbers ke hisaab se tips degi.',
        action: { label: 'Add my numbers', type: 'page', page: 'numbers-form' }
      });
      return out;
    }

    // ---------- 2. emergency fund ----------
    const cash = holdings
      .filter((h) => ['cash', 'savings', 'fd', 'rd'].indexOf(h.type) !== -1)
      .reduce((s, h) => s + (safe(() => window.FHInstruments.compute(h, today).currentValue, 0) || 0), 0);
    if (monthlyNeed > 0) {
      const need = monthlyNeed * 6;
      if (cash < need) {
        const gap = need - cash;
        out.push({
          id: 'emergency', tone: 'high', pri: 90,
          title: 'Emergency fund ' + (cash > 0 ? 'kam hai' : 'nahi hai'),
          body: '6 mahine ke kharche = ' + money(need) + '. Abhi ' + money(cash) + ' hai — ' + money(gap) + ' ki kami hai.',
          action: { label: 'Emergency fund plan', type: 'tool', id: 'emergency-fund' }
        });
      }
    }

    // ---------- 3. mehnga loan (card) ----------
    const costly = liabilities.filter((l) => {
      const r = Number(l.rate) || 0;
      const t = String(l.type || '').toLowerCase();
      return t.indexOf('card') !== -1 || r >= 20;
    });
    if (costly.length) {
      const worst = costly.slice().sort((a, b) => (Number(b.rate) || 0) - (Number(a.rate) || 0))[0];
      out.push({
        id: 'costly-debt', tone: 'high', pri: 88,
        title: 'Sabse pehle ' + (worst.name || 'card') + ' clear karo',
        body: (Number(worst.rate) || 0) + '% saalana — kisi bhi investment se zyada mehnga. Isse pehle SIP badhane ka fayda kam hai.',
        action: { label: 'Loans dekho', type: 'page', page: 'loans' }
      });
    }

    // ---------- 4. EMI burden ----------
    const emi = (budget && budget.emiTotal) || safe(() => window.FHLoans.emiTotal(liabilities), 0) || 0;
    const emiRatio = income > 0 ? emi / income : 0;
    if (income > 0 && emiRatio > 0.4 && emiRatio < 3) {
      out.push({
        id: 'emi-load', tone: 'warn', pri: 80,
        title: 'EMI income ka ' + Math.round(emiRatio * 100) + '%',
        body: '40% se zyada EMI ka matlab koi bhi naya loan mushkil hoga aur bachat dab jayegi.',
        action: { label: 'Loans & EMIs', type: 'page', page: 'loans' }
      });
    }

    // ---------- 5. savings rate ----------
    if (income > 0 && budget && budget.rate !== null) {
      if (budget.rate < 20) {
        out.push({
          id: 'low-savings', tone: 'warn', pri: 70,
          title: 'Bachat sirf ' + Math.round(budget.rate) + '%',
          body: '20% se kam bachat par goal time par poore nahi honge. Ek chhota auto-transfer ' + money(Math.max(500, Math.round(income * 0.05 / 500) * 500)) + ' se shuru karo.',
          action: { label: 'Budget kholo', type: 'page', page: 'numbers' }
        });
      } else if (budget.rate >= 30) {
        out.push({
          id: 'good-savings', tone: 'good', pri: 40,
          title: 'Bachat ' + Math.round(budget.rate) + '% — badhiya',
          body: 'Is surplus ko idle na rakho: goal ke hisaab se SIP ya FD me daalo.',
          action: { label: 'Tools dekho', type: 'page', page: 'tools' }
        });
      }
    }

    // ---------- 6. goal behind schedule ----------
    const behind = [];
    goals.forEach((g) => {
      const r = safe(() => window.FHGoals.compute(g, holdings, today), null);
      if (!r || r.done) return;
      const totalMonths = months(new Date(g.startDate || today), new Date((g.targetDate || '') + 'T00:00:00'));
      const elapsed = months(new Date(g.startDate || today), today);
      const expected = totalMonths > 0 ? (elapsed / totalMonths) * 100 : 0;
      if (totalMonths > 0 && r.progress + 10 < expected) behind.push({ g, r, gap: expected - r.progress });
    });
    if (behind.length) {
      const b = behind[0];
      out.push({
        id: 'goal-behind', tone: 'warn', pri: 75,
        title: '"' + (b.g.name || 'Goal') + '" schedule se peeche',
        body: 'Target ka ' + Math.round(b.r.progress) + '% hua, hona chahiye tha ' + Math.round(b.r.progress + b.gap) + '%. Monthly ' + money(b.r.monthly) + ' se poora hoga.',
        action: { label: 'Goals kholo', type: 'page', page: 'goals' }
      });
    }

    // ---------- 7. FD rate vs best bank ----------
    const fds = holdings.filter((h) => h.type === 'fd' || h.type === 'rd');
    if (fds.length && banks.length) {
      const bestRate = banks.reduce((m, b) => Math.max(m, Number(b.rates && b.rates['3y']) || 0), 0);
      fds.forEach((f) => {
        const r = Number(f.rate) || 0;
        const amt = safe(() => window.FHInstruments.compute(f, today).currentValue, 0) || 0;
        if (bestRate && r > 0 && bestRate - r >= 0.75 && amt > 0) {
          const extra = Math.round(amt * ((bestRate - r) / 100));
          out.push({
            id: 'fd-rate-' + f.id, tone: 'tip', pri: 60,
            title: (f.nickname || 'Aapka FD') + ' ' + r + '% par hai',
            body: '3-saal ka best rate ' + bestRate + '% hai. Same paisa wahan ' + money(extra) + '/saal zyada deta.',
            action: { label: 'Bank rates dekho', type: 'bankRates' }
          });
        }
      });
    }

    // ---------- 8. equity mix vs age ----------
    const age = Number(profile.age) || 0;
    if (age > 0 && holdings.length) {
      const equity = holdings
        .filter((h) => ['stock', 'etf', 'mf', 'equity'].indexOf(h.type) !== -1)
        .reduce((s, h) => s + (safe(() => window.FHInstruments.compute(h, today).currentValue, 0) || 0), 0);
      const total = (nw && nw.assetsTotal) || summary.currentValue || 0;
      if (total > 0) {
        const pct = (equity / total) * 100;
        const cap = Math.max(30, 100 - age);
        if (pct > cap + 15) {
          out.push({
            id: 'equity-high', tone: 'warn', pri: 65,
            title: 'Equity ' + Math.round(pct) + '% — thoda zyada',
            body: 'Aapki age ke liye ' + cap + '% tak theek mana jata hai. Market 30% gire to portfolio bhi utna girega.',
            action: { label: 'Portfolio dekho', type: 'page', page: 'holdings' }
          });
        }
      }
    }

    // ---------- 9. weak quiz topic ----------
    const byCat = {};
    Object.keys(quizzes).forEach((id) => {
      const a = articles.filter((x) => x.id === id)[0];
      if (!a) return;
      const c = a.category;
      byCat[c] = byCat[c] || { score: 0, max: 0, n: 0 };
      byCat[c].score += quizzes[id].score;
      byCat[c].max += quizzes[id].total;
      byCat[c].n += 1;
    });
    const weak = Object.keys(byCat)
      .map((c) => ({ c, pct: byCat[c].max ? (byCat[c].score / byCat[c].max) * 100 : 100, n: byCat[c].n }))
      .filter((x) => x.n >= 2 && x.pct < 60)
      .sort((a, b) => a.pct - b.pct)[0];
    if (weak) {
      const cat = ((window.FHLearnContent && window.FHLearnContent.categories) || []).filter((x) => x.id === weak.c)[0];
      out.push({
        id: 'weak-topic', tone: 'info', pri: 50,
        title: (cat ? cat.title : weak.c) + ' me ' + Math.round(weak.pct) + '%',
        body: '2-3 articles padhne se yahi score 80%+ ho jata hai — paisa samajhna aasan ho jayega.',
        action: { label: 'Revise ' + (cat ? cat.title : weak.c), type: 'category', id: weak.c }
      });
    }

    // ---------- 10. idle cash ----------
    if (monthlyNeed > 0 && cash > monthlyNeed * 6 && !holdings.some((h) => ['mf', 'stock', 'etf'].indexOf(h.type) !== -1)) {
      out.push({
        id: 'idle-cash', tone: 'tip', pri: 55,
        title: 'Paisa idle baitha hai',
        body: money(cash) + ' cash/FD me hai, par ek bhi market investment nahi. 5+ saal ke goal ke liye ek index fund SIP sochо.',
        action: { label: 'SIP calculator', type: 'tool', id: 'sip' }
      });
    }

    // ---------- 11. goals nahi bane ----------
    if (!goals.length && income > 0) {
      out.push({
        id: 'no-goals', tone: 'info', pri: 45,
        title: 'Ek bhi goal nahi',
        body: 'Goal ke bina bachat ka koi lakshya nahi. Retirement ya emergency fund ka goal banao — app monthly amount nikal degi.',
        action: { label: 'Goal banao', type: 'page', page: 'goals' }
      });
    }

    // ---------- 12. padhna baaki ----------
    if (articles.length && reading.length < 5) {
      out.push({
        id: 'start-reading', tone: 'info', pri: 30,
        title: 'Learn me ' + (articles.length - reading.length) + ' articles bache hain',
        body: 'Roz 5 minute — 10 articles padhne par paisa samajhna kaafi aasan ho jata hai.',
        action: { label: 'Learn kholo', type: 'page', page: 'learn' }
      });
    }

    return out.sort((a, b) => b.pri - a.pri);
  }

  function top(n, now) {
    return build(now).slice(0, n || 3);
  }

  function count(now) {
    return build(now).length;
  }

  return { build, top, count };
})();
