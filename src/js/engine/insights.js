/* js/engine/insights.js — on-device insight engine (no network, no AI API)
 *
 * Each insight: { id, tone, pri, impact, title, body, why, action }
 *  - pri    : base priority (higher = more important)
 *  - impact : rupees saved or gained (used as a tie-breaker)
 *  - why    : one line explaining where the number came from
 *  - snooze : user can hide an insight for 7 days
 */
window.FHInsights = (() => {
  const money = (v) => (window.FHFormat ? window.FHFormat.money(v) : '₹' + Math.round(v).toLocaleString('en-IN'));
  const months = (a, b) => Math.max(0, Math.round((b - a) / (1000 * 60 * 60 * 24 * 30.4)));
  const SNOOZE_KEY = 'fh_insight_snooze';
  const SNOOZE_DAYS = 7;

  function safe(fn, fallback) {
    try { return fn(); } catch (e) { return fallback; }
  }

  // ---------- snooze ----------
  function snoozeMap() {
    try { return JSON.parse(localStorage.getItem(SNOOZE_KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function snooze(id) {
    const m = snoozeMap();
    m[id] = Date.now();
    try { localStorage.setItem(SNOOZE_KEY, JSON.stringify(m)); } catch (e) {}
  }
  function isSnoozed(id) {
    const t = snoozeMap()[id];
    return !!t && (Date.now() - t) < SNOOZE_DAYS * 86400000;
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
    const bills = safe(() => window.FHStore.bills(), []) || [];

    const hasBudget = !!(budget && budget.manualIncome > 0);
    const income = hasBudget ? budget.income : (Number(profile.income) || (budget ? budget.income : 0));
    const expense = hasBudget ? budget.expense : (Number(profile.expense) || (budget ? budget.expense : 0));
    const monthlyNeed = expense > 0 ? expense : 0;
    const slab = Number(profile.slab) || 0;
    const age = Number(profile.age) || 0;
    const dependents = Number(profile.dependents) || 0;
    const risk = String(profile.risk || '').toLowerCase();

    // ---------- 1. nothing entered yet ----------
    if (!holdings.length && !goals.length && !income && !liabilities.length) {
      out.push({
        id: 'start', tone: 'info', pri: 100, impact: 0,
        title: 'Take your first step',
        body: 'Add your income, expenses and one goal — after that the app gives tips based on your own numbers.',
        why: 'No income, expenses, holdings or goals are saved yet.',
        action: { label: 'Add my numbers', type: 'page', page: 'numbers-form' }
      });
      return out;
    }

    // ---------- shared values ----------
    const cashHoldings = holdings.filter((h) => ['cash', 'savings', 'fd', 'rd'].indexOf(h.type) !== -1);
    const cash = cashHoldings.reduce((s, h) => s + (safe(() => window.FHInstruments.compute(h, today).currentValue, 0) || 0), 0);
    const assetsTotal = (nw && nw.assetsTotal) || summary.currentValue || 0;
    const equityValue = holdings
      .filter((h) => ['stock', 'etf', 'mf', 'equity'].indexOf(h.type) !== -1)
      .reduce((s, h) => s + (safe(() => window.FHInstruments.compute(h, today).currentValue, 0) || 0), 0);
    const bestBankRate = banks.reduce((m, b) => Math.max(m, Number(b.rates && b.rates['3y']) || 0), 0);

    // ---------- 2. emergency fund (goal-aware) ----------
    const emergencyGoal = goals.filter((g) => String(g.type || '').toLowerCase() === 'emergency'
      || /emergency/i.test(String(g.name || '')))[0];
    const emergencyGoalRow = emergencyGoal ? safe(() => window.FHGoals.compute(emergencyGoal, holdings, today), null) : null;

    if (emergencyGoalRow) {
      if (!emergencyGoalRow.done && emergencyGoalRow.progress < 100) {
        out.push({
          id: 'emergency-goal', tone: emergencyGoalRow.progress < 50 ? 'high' : 'warn', pri: 90, impact: 0,
          title: (emergencyGoal.name || 'Emergency fund') + ' — ' + Math.round(emergencyGoalRow.progress) + '% done',
          body: money(emergencyGoalRow.saved) + ' of ' + money(emergencyGoalRow.target) + '. ' + money(emergencyGoalRow.remaining) + ' left'
            + (emergencyGoalRow.monthly > 0 ? ' — about ' + money(emergencyGoalRow.monthly) + ' a month to finish on time.' : '.'),
          why: 'From your Emergency fund goal and the holdings linked to it.',
          action: { label: 'Open goal', type: 'page', page: 'goals' }
        });
      }
    } else if (monthlyNeed > 0) {
      // dependents ke hisaab se target months
      const targetMonths = dependents >= 2 ? 9 : (dependents === 1 ? 7 : 6);
      const need = monthlyNeed * targetMonths;
      if (cash < need) {
        const gap = need - cash;
        out.push({
          id: 'emergency', tone: 'high', pri: 90, impact: 0,
          title: 'Emergency fund ' + (cash > 0 ? 'is short' : 'is missing'),
          body: targetMonths + ' months of expenses is ' + money(need) + '. You have ' + money(cash) + ' — a gap of ' + money(gap) + '.',
          why: targetMonths + ' months because you have ' + dependents + ' dependent(s).',
          action: { label: 'Emergency fund plan', type: 'tool', id: 'emergency-fund' }
        });
      }
    }

    // ---------- 3. expensive debt ----------
    const costly = liabilities.filter((l) => {
      const r = Number(l.rate) || 0;
      const t = String(l.type || '').toLowerCase();
      return t.indexOf('card') !== -1 || r >= 20;
    });
    if (costly.length) {
      const worst = costly.slice().sort((a, b) => (Number(b.rate) || 0) - (Number(a.rate) || 0))[0];
      const worstRate = Number(worst.rate) || 0;
      const outstanding = Number(worst.outstanding) || 0;
      out.push({
        id: 'costly-debt', tone: 'high', pri: 88, impact: Math.round(outstanding * worstRate / 100),
        title: 'Clear ' + (worst.name || 'your card') + ' first',
        body: worstRate + '% a year — costlier than any investment return. Raising a SIP before this helps little.',
        why: 'Interest cost on ' + money(outstanding) + ' at ' + worstRate + '%.',
        action: { label: 'See loans', type: 'page', page: 'loans' }
      });
    }

    // ---------- 4. EMI load ----------
    const emi = (budget && budget.emiTotal) || safe(() => window.FHLoans.emiTotal(liabilities), 0) || 0;
    const emiRatio = income > 0 ? emi / income : 0;
    if (income > 0 && emiRatio > 0.4 && emiRatio < 3) {
      out.push({
        id: 'emi-load', tone: 'warn', pri: 80, impact: 0,
        title: 'EMI takes ' + Math.round(emiRatio * 100) + '% of income',
        body: 'Above 40% makes a new loan harder to get and squeezes your savings.',
        why: 'Monthly EMIs ' + money(emi) + ' against income ' + money(income) + '.',
        action: { label: 'Loans & EMIs', type: 'page', page: 'loans' }
      });
    }

    // ---------- 5. savings rate ----------
    if (income > 0 && budget && budget.rate !== null) {
      if (budget.rate < 0) {
        const over = Math.abs(income - expense);
        out.push({
          id: 'overspend', tone: 'high', pri: 92, impact: 0,
          title: 'You are spending more than you earn',
          body: 'Expenses are ' + money(over) + ' more than income this month. Fix the biggest line first before adding any new investment.',
          why: 'Income ' + money(income) + ', expenses ' + money(expense) + '.',
          action: { label: 'Open budget', type: 'page', page: 'numbers' }
        });
      } else if (budget.rate < 20) {
        const suggested = Math.max(500, Math.round(income * 0.05 / 500) * 500);
        out.push({
          id: 'low-savings', tone: 'warn', pri: 70, impact: suggested * 12,
          title: 'Savings are only ' + Math.round(budget.rate) + '%',
          body: 'Below 20% means goals will not finish on time. Start with a small auto-transfer of ' + money(suggested) + '.',
          why: 'Income ' + money(income) + ', expenses ' + money(expense) + '.',
          action: { label: 'Open budget', type: 'page', page: 'numbers' }
        });
      } else if (budget.rate >= 30) {
        out.push({
          id: 'good-savings', tone: 'good', pri: 40, impact: 0,
          title: 'Savings at ' + Math.round(budget.rate) + '% — good',
          body: 'Do not leave the surplus idle — put it into a SIP or FD that matches a goal.',
          why: 'Income ' + money(income) + ', expenses ' + money(expense) + '.',
          action: { label: 'See tools', type: 'page', page: 'tools' }
        });
      }
    }

    // ---------- 6. goal behind schedule ----------
    const behind = [];
    goals.forEach((g) => {
      const isEmergency = String(g.type || '').toLowerCase() === 'emergency' || /emergency/i.test(String(g.name || ''));
      if (isEmergency) return;                       // covered above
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
        id: 'goal-behind', tone: 'warn', pri: 75, impact: 0,
        title: '"' + (b.g.name || 'Goal') + '" is behind schedule',
        body: 'You are at ' + Math.round(b.r.progress) + '%, on track needs ' + Math.round(b.r.progress + b.gap) + '%. Monthly ' + money(b.r.monthly) + ' closes the gap.',
        why: 'Progress compared with time elapsed since the goal start date.',
        action: { label: 'Open goals', type: 'page', page: 'goals' }
      });
    }

    // ---------- 7. goal not affordable ----------
    const monthlySaving = Math.max(0, income - expense);
    const heavy = goals
      .map((g) => ({ g, r: safe(() => window.FHGoals.compute(g, holdings, today), null) }))
      .filter((x) => x.r && !x.r.done && x.r.monthly > 0 && monthlySaving > 0 && x.r.monthly > monthlySaving * 0.5)
      .sort((a, b) => b.r.monthly - a.r.monthly)[0];
    if (heavy) {
      out.push({
        id: 'goal-feasibility', tone: 'warn', pri: 72, impact: 0,
        title: '"' + (heavy.g.name || 'Goal') + '" needs ' + money(heavy.r.monthly) + ' a month',
        body: 'That is more than half of what you save each month (' + money(monthlySaving) + '). Push the date, raise the saving, or split the goal.',
        why: 'Monthly amount from the goal target and its date.',
        action: { label: 'Open goals', type: 'page', page: 'goals' }
      });
    }

    // ---------- 8. FD rate vs best bank ----------
    const fds = holdings.filter((h) => h.type === 'fd' || h.type === 'rd');
    if (fds.length && banks.length) {
      fds.forEach((f) => {
        const r = Number(f.rate) || 0;
        const amt = safe(() => window.FHInstruments.compute(f, today).currentValue, 0) || 0;
        if (bestBankRate && r > 0 && bestBankRate - r >= 0.75 && amt > 0) {
          const extra = Math.round(amt * ((bestBankRate - r) / 100));
          out.push({
            id: 'fd-rate-' + f.id, tone: 'tip', pri: 60, impact: extra,
            title: (f.nickname || 'Your FD') + ' earns ' + r + '%',
            body: 'The best 3-year rate is ' + bestBankRate + '%. The same money earns ' + money(extra) + ' more a year there.',
            why: 'Your rate ' + r + '% compared with the best listed bank rate.',
            action: { label: 'See bank rates', type: 'bankRates' }
          });
        }
      });
    }

    // ---------- 9. FD maturing soon ----------
    holdings.forEach((h) => {
      if (h.type !== 'fd' && h.type !== 'rd') return;
      const r = safe(() => window.FHInstruments.compute(h, today), null);
      if (!r || !r.maturityDate || r.matured) return;
      const d = Math.round((new Date(r.maturityDate) - today) / 86400000);
      if (d < 0 || d > 60) return;
      out.push({
        id: 'fd-maturity-' + h.id, tone: 'info', pri: 68, impact: 0,
        title: (h.nickname || 'Your FD') + ' matures in ' + d + ' days',
        body: 'Before renewing, ask for the current 3-year rate'
          + (bestBankRate ? ' — the best listed is ' + bestBankRate + '%.' : '.'),
        why: 'Maturity date ' + new Date(r.maturityDate).toISOString().slice(0, 10) + '.',
        action: { label: 'See bank rates', type: 'bankRates' }
      });
    });

    // ---------- 10. idle cash ----------
    if (monthlyNeed > 0 && cash > monthlyNeed * 3 && !fds.length && bestBankRate) {
      const extra = Math.round(cash * (bestBankRate / 100));
      out.push({
        id: 'idle-cash', tone: 'tip', pri: 66, impact: extra,
        title: money(cash) + ' is sitting idle',
        body: 'That is more than 3 months of expenses and none of it is in a deposit. A 3-year FD at ' + bestBankRate + '% would earn about ' + money(extra) + ' a year.',
        why: 'Cash and savings against ' + money(monthlyNeed) + ' of monthly expenses.',
        action: { label: 'Open FD calculator', type: 'tool', id: 'fd' }
      });
    }

    // ---------- 11. 80C gap ----------
    if (slab > 0) {
      const fy = today.getMonth() >= 3 ? today.getFullYear() : today.getFullYear() - 1;
      const fyEnd = new Date(fy + 1, 2, 31);
      const monthsLeft = months(today, fyEnd);
      const used80c = holdings
        .filter((h) => ['ppf', 'ssy', 'nsc', 'kvp', 'elss'].indexOf(h.type) !== -1)
        .reduce((s, h) => s + (Number(h.amount) || 0), 0);
      const gap = 150000 - used80c;
      if (gap > 5000 && monthsLeft > 0 && monthsLeft <= 12) {
        const perMonth = Math.round(gap / monthsLeft);
        out.push({
          id: '80c-gap', tone: 'tip', pri: 64, impact: Math.round(gap * slab / 100),
          title: 'Section 80C: ' + money(gap) + ' unused',
          body: 'You can still put ' + money(gap) + ' into PPF, ELSS or life insurance this year — about ' + money(perMonth) + ' a month for ' + monthsLeft + ' months.',
          why: 'Tax slab ' + slab + '% and ' + money(used80c) + ' already used in 80C-eligible holdings.',
          action: { label: 'PPF calculator', type: 'tool', id: 'ppf' }
        });
      }
    }

    // ---------- 12. NPS extra deduction ----------
    if (slab > 0) {
      const hasNps = holdings.some((h) => String(h.type || '').toLowerCase().indexOf('nps') !== -1);
      if (!hasNps) {
        out.push({
          id: 'nps-gap', tone: 'tip', pri: 58, impact: Math.round(50000 * slab / 100),
          title: 'NPS has an extra ' + money(50000) + ' deduction',
          body: 'Section 80CCD(1B) is over and above 80C. At your slab that can save about ' + money(Math.round(50000 * slab / 100)) + ' in tax a year.',
          why: 'No NPS holding found and your slab is ' + slab + '%.',
          action: { label: 'NPS calculator', type: 'tool', id: 'nps' }
        });
      }
    }

    // ---------- 13. loan prepayment ----------
    const bigLoan = liabilities
      .filter((l) => (Number(l.outstanding) || 0) > 100000 && (Number(l.rate) || 0) >= 8)
      .sort((a, b) => (Number(b.rate) || 0) - (Number(a.rate) || 0))[0];
    if (bigLoan) {
      const rate = Number(bigLoan.rate) || 0;
      const out2 = Number(bigLoan.outstanding) || 0;
      const yrs = Math.max(1, Math.round((Number(bigLoan.tenureMonths) || 60) / 12));
      const saved = Math.round(50000 * (rate / 100) * yrs);
      out.push({
        id: 'prepay-' + bigLoan.id, tone: 'tip', pri: 62, impact: saved,
        title: 'A ' + money(50000) + ' prepayment on ' + (bigLoan.name || 'your loan'),
        body: 'At ' + rate + '% over about ' + yrs + ' years that saves roughly ' + money(saved) + ' in interest.',
        why: 'Outstanding ' + money(out2) + ' at ' + rate + '%.',
        action: { label: 'Loan calculator', type: 'tool', id: 'loan' }
      });
    }

    // ---------- 14. concentration risk ----------
    if (assetsTotal > 0 && holdings.length >= 2) {
      const biggest = holdings
        .map((h) => ({ h, v: safe(() => window.FHInstruments.compute(h, today).currentValue, 0) || 0 }))
        .sort((a, b) => b.v - a.v)[0];
      const pct = (biggest.v / assetsTotal) * 100;
      if (pct >= 40) {
        out.push({
          id: 'concentration', tone: 'warn', pri: 63, impact: 0,
          title: Math.round(pct) + '% of your money is in one place',
          body: (biggest.h.nickname || 'One holding') + ' holds ' + money(biggest.v) + ' of your ' + money(assetsTotal) + '. A problem in that one asset hits your whole net worth.',
          why: 'Largest holding against total assets.',
          action: { label: 'See portfolio', type: 'page', page: 'holdings' }
        });
      }
    }

    // ---------- 15. equity mix vs age ----------
    if (age > 0 && assetsTotal > 0) {
      const pct = (equityValue / assetsTotal) * 100;
      const cap = Math.max(30, 100 - age);
      if (pct > cap + 15) {
        out.push({
          id: 'equity-high', tone: 'warn', pri: 65, impact: 0,
          title: 'Equity at ' + Math.round(pct) + '% — a bit high',
          body: 'For your age about ' + cap + '% is the usual limit. A 30% market fall would hit your portfolio just as hard.',
          why: 'Equity holdings against total assets, compared with the 100-minus-age guide.',
          action: { label: 'See portfolio', type: 'page', page: 'holdings' }
        });
      }
    }

    // ---------- 16. risk profile mismatch ----------
    if (risk && assetsTotal > 0) {
      const pct = (equityValue / assetsTotal) * 100;
      if (risk.indexOf('low') !== -1 && pct > 40) {
        out.push({
          id: 'risk-mismatch', tone: 'warn', pri: 61, impact: 0,
          title: 'Your risk setting and portfolio do not match',
          body: 'You chose a low risk profile, but ' + Math.round(pct) + '% of your money is in equity. Either change the setting or rebalance.',
          why: 'Risk profile "' + profile.risk + '" against equity share.',
          action: { label: 'About you', type: 'page', page: 'about-you' }
        });
      }
    }

    // ---------- 17. subscription / repeat bills ----------
    const monthly = bills.filter((b) => b && b.repeat === 'monthly');
    if (monthly.length >= 3) {
      const total = monthly.reduce((s, b) => s + (Number(b.amount) || 0), 0);
      if (total > 0) {
        out.push({
          id: 'subscriptions', tone: 'info', pri: 52, impact: Math.round(total * 12 * 0.25),
          title: monthly.length + ' monthly bills cost ' + money(total) + ' a month',
          body: 'That is ' + money(total * 12) + ' a year. Check for one you no longer use — even one small bill adds up.',
          why: 'From the bills you saved with a monthly repeat.',
          action: { label: 'Open bills', type: 'page', page: 'bills' }
        });
      }
    }

    // ---------- 18. weak quiz topic ----------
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
        id: 'weak-topic', tone: 'info', pri: 50, impact: 0,
        title: (cat ? cat.title : weak.c) + ' quiz at ' + Math.round(weak.pct) + '%',
        body: 'Reading 2-3 articles takes this past 80% and makes the money side easier.',
        why: 'From your quiz answers in this category.',
        action: { label: 'Revise ' + (cat ? cat.title : weak.c), type: 'category', id: weak.c }
      });
    }

    // ---------- 19. no goals ----------
    if (!goals.length && income > 0) {
      out.push({
        id: 'no-goals', tone: 'info', pri: 45, impact: 0,
        title: 'No goals yet',
        body: 'Savings without a goal have no direction. Create a retirement or emergency fund goal — the app works out the monthly amount.',
        why: 'No goals are saved.',
        action: { label: 'Create a goal', type: 'page', page: 'goals' }
      });
    }

    // ---------- 20. reading ----------
    if (articles.length && reading.length < 5) {
      out.push({
        id: 'start-reading', tone: 'info', pri: 30, impact: 0,
        title: (articles.length - reading.length) + ' articles left in Learn',
        body: 'Five minutes a day — ten articles make the money side much easier to follow.',
        why: 'Based on how many articles you have finished.',
        action: { label: 'Open Learn', type: 'page', page: 'learn' }
      });
    }

    // snooze hatao, phir priority + impact se sort
    const visible = out.filter((x) => !isSnoozed(x.id));
    return visible.sort((a, b) => (b.pri - a.pri) || ((b.impact || 0) - (a.impact || 0)));
  }

  function top(n, now) {
    return build(now).slice(0, n || 3);
  }

  function count(now) {
    return build(now).length;
  }

  return { build, top, count, snooze, isSnoozed };
})();
