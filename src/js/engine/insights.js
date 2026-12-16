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
        title: 'Take your first step',
        body: 'Add your income, expenses and one goal — after that the app gives tips based on your own numbers.',
        action: { label: 'Add my numbers', type: 'page', page: 'numbers-form' }
      });
      return out;
    }

    // ---------- 2. emergency fund ----------
    const cash = holdings
      .filter((h) => ['cash', 'savings', 'fd', 'rd'].indexOf(h.type) !== -1)
      .reduce((s, h) => s + (safe(() => window.FHInstruments.compute(h, today).currentValue, 0) || 0), 0);
    // agar user ka apna Emergency fund goal hai to usi ke numbers dikhao (duplicate na ho)
    const emergencyGoal = goals.filter((g) => String(g.type || '').toLowerCase() === 'emergency'
      || /emergency/i.test(String(g.name || '')))[0];
    const emergencyGoalRow = emergencyGoal ? safe(() => window.FHGoals.compute(emergencyGoal, holdings, today), null) : null;

    if (emergencyGoalRow) {
      // goal hai — uski progress bolo, apna alag 6-month number na banao
      if (!emergencyGoalRow.done && emergencyGoalRow.progress < 100) {
        const left = emergencyGoalRow.remaining;
        out.push({
          id: 'emergency-goal', tone: emergencyGoalRow.progress < 50 ? 'high' : 'warn', pri: 90,
          title: (emergencyGoal.name || 'Emergency fund') + ' — ' + Math.round(emergencyGoalRow.progress) + '% done',
          body: money(emergencyGoalRow.saved) + ' of ' + money(emergencyGoalRow.target) + '. ' + money(left) + ' left'
            + (emergencyGoalRow.monthly > 0 ? ' — about ' + money(emergencyGoalRow.monthly) + ' a month to finish on time.' : '.'),
          action: { label: 'Open goal', type: 'page', page: 'goals' }
        });
      }
    } else if (monthlyNeed > 0) {
      const need = monthlyNeed * 6;
      if (cash < need) {
        const gap = need - cash;
        out.push({
          id: 'emergency', tone: 'high', pri: 90,
          title: 'Emergency fund ' + (cash > 0 ? 'is short' : 'is missing'),
          body: 'Six months of expenses is ' + money(need) + '. You have ' + money(cash) + ' — a gap of ' + money(gap) + '.',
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
        title: 'Clear ' + (worst.name || 'your card') + ' first',
        body: (Number(worst.rate) || 0) + '% a year — costlier than any investment return. Raising a SIP before this helps little.',
        action: { label: 'See loans', type: 'page', page: 'loans' }
      });
    }

    // ---------- 4. EMI burden ----------
    const emi = (budget && budget.emiTotal) || safe(() => window.FHLoans.emiTotal(liabilities), 0) || 0;
    const emiRatio = income > 0 ? emi / income : 0;
    if (income > 0 && emiRatio > 0.4 && emiRatio < 3) {
      out.push({
        id: 'emi-load', tone: 'warn', pri: 80,
        title: 'EMI income ka ' + Math.round(emiRatio * 100) + '%',
        body: 'Above 40% makes a new loan harder to get and squeezes your savings.',
        action: { label: 'Loans & EMIs', type: 'page', page: 'loans' }
      });
    }

    // ---------- 5. savings rate ----------
    if (income > 0 && budget && budget.rate !== null) {
      if (budget.rate < 20) {
        out.push({
          id: 'low-savings', tone: 'warn', pri: 70,
          title: 'Savings are only ' + Math.round(budget.rate) + '%',
          body: 'Below 20% means goals will not finish on time. Start with a small auto-transfer of ' + money(Math.max(500, Math.round(income * 0.05 / 500) * 500)) + '.',
          action: { label: 'Open budget', type: 'page', page: 'numbers' }
        });
      } else if (budget.rate >= 30) {
        out.push({
          id: 'good-savings', tone: 'good', pri: 40,
          title: 'Savings at ' + Math.round(budget.rate) + '% — good',
          body: 'Do not leave the surplus idle — put it into a SIP or FD that matches a goal.',
          action: { label: 'See tools', type: 'page', page: 'tools' }
        });
      }
    }

    // ---------- 6. goal behind schedule ----------
    const behind = [];
    goals.forEach((g) => {
      const r = safe(() => window.FHGoals.compute(g, holdings, today), null);
      if (!r || r.done) return;
      if (String(g.type || '').toLowerCase() === 'emergency' || /emergency/i.test(String(g.name || ''))) return;   // upar cover ho gaya
      const totalMonths = months(new Date(g.startDate || today), new Date((g.targetDate || '') + 'T00:00:00'));
      const elapsed = months(new Date(g.startDate || today), today);
      const expected = totalMonths > 0 ? (elapsed / totalMonths) * 100 : 0;
      if (totalMonths > 0 && r.progress + 10 < expected) behind.push({ g, r, gap: expected - r.progress });
    });
    if (behind.length) {
      const b = behind[0];
      out.push({
        id: 'goal-behind', tone: 'warn', pri: 75,
        title: '"' + (b.g.name || 'Goal') + '" is behind schedule',
        body: 'You are at ' + Math.round(b.r.progress) + '%, on track needs ' + Math.round(b.r.progress + b.gap) + '%. Monthly ' + money(b.r.monthly) + ' closes the gap.',
        action: { label: 'Open goals', type: 'page', page: 'goals' }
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
            title: (f.nickname || 'Your FD') + ' earns ' + r + '%',
            body: 'The best 3-year rate is ' + bestRate + '%. The same money earns ' + money(extra) + ' more a year there.',
            action: { label: 'See bank rates', type: 'bankRates' }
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
            title: 'Equity at ' + Math.round(pct) + '% — a bit high',
            body: 'For your age about ' + cap + '% is the usual limit. A 30% market fall would hit your portfolio just as hard.',
            action: { label: 'See portfolio', type: 'page', page: 'holdings' }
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
        body: 'Reading 2-3 articles takes this past 80% and makes the money side easier.',
        action: { label: 'Revise ' + (cat ? cat.title : weak.c), type: 'category', id: weak.c }
      });
    }

    // ---------- 10. idle cash ----------
    if (monthlyNeed > 0 && cash > monthlyNeed * 6 && !holdings.some((h) => ['mf', 'stock', 'etf'].indexOf(h.type) !== -1)) {
      out.push({
        id: 'idle-cash', tone: 'tip', pri: 55,
        title: 'Your money is sitting idle',
        body: money(cash) + ' is in cash or FDs, with no market investment. For a 5+ year goal an index fund SIP is worth a look.',
        action: { label: 'SIP calculator', type: 'tool', id: 'sip' }
      });
    }

    // ---------- 11. goals nahi bane ----------
    if (!goals.length && income > 0) {
      out.push({
        id: 'no-goals', tone: 'info', pri: 45,
        title: 'No goals yet',
        body: 'Savings without a goal have no direction. Create a retirement or emergency fund goal — the app works out the monthly amount.',
        action: { label: 'Create a goal', type: 'page', page: 'goals' }
      });
    }

    // ---------- 12. padhna baaki ----------
    if (articles.length && reading.length < 5) {
      out.push({
        id: 'start-reading', tone: 'info', pri: 30,
        title: (articles.length - reading.length) + ' articles left in Learn',
        body: 'Five minutes a day — ten articles make the money side much easier to follow.',
        action: { label: 'Open Learn', type: 'page', page: 'learn' }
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
