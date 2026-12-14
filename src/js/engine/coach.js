/* js/coach.js — rule-based coach: aapke numbers se agla kadam */
window.FHCoach = (() => {
  const money = (v) => window.FHFormat.money(v);
  const DAY = 86400000;
  const MONTH_MS = 30 * DAY;

  function pct(a, b) { return b > 0 ? (a / b) * 100 : 0; }

  function build(now) {
    const today = now || new Date();
    const holdings = window.FHStore.instruments();
    const loans = window.FHStore.liabilities();
    const goals = window.FHStore.goals();
    const budget = window.FHBudget.totals(today);
    const dismissed = window.FHStore.coachDismissed();

    const cards = [];
    const add = (c) => cards.push(c);

    const assetsTotal = window.FHInstruments.summary(holdings).currentValue;
    const essentials = budget.essentials || 0;
    const emergencyTarget = essentials * 6;

    // 1) kuch bhi bhara nahi
    if (!budget.income && !holdings.length && !loans.length && !goals.length) {
      add({
        id: 'setup', tone: 'info',
        title: 'Finish setup in 2 minutes',
        body: 'Add your monthly income and one holding — your dashboard will fill itself.',
        action: 'Add budget', page: 'numbers-form'
      });
      return pick(cards, dismissed);
    }

    // 2) kharch income se zyada
    if (budget.income > 0 && budget.savings < 0) {
      add({
        id: 'overspend', tone: 'warn',
        title: 'You are spending more than you earn',
        body: 'Expenses are ' + money(Math.abs(budget.savings)) + ' more than income this month.',
        action: 'Open budget', page: 'numbers-form'
      });
    }

    // 3) emergency fund
    if (emergencyTarget > 0) {
      const p = pct(assetsTotal, emergencyTarget);
      if (p < 100) {
        add({
          id: 'emergency', tone: p < 50 ? 'warn' : 'info',
          title: 'Emergency fund is ' + Math.round(p) + '% done',
          body: 'Target ' + money(emergencyTarget) + ' (6 months of essentials). You need ' + money(Math.max(0, emergencyTarget - assetsTotal)) + ' more.',
          action: 'Open goals', page: 'goals'
        });
      }
    }

    // 4) savings rate kam
    if (budget.income > 0 && budget.rate !== null && budget.rate >= 0 && budget.rate < 10) {
      add({
        id: 'savings-low', tone: 'warn',
        title: 'You save only ' + Math.round(budget.rate) + '%',
        body: 'Aim for 20%. Saving ' + money(Math.max(0, budget.income * 0.2 - budget.savings)) + ' more each month would get you there.',
        action: 'Open budget', page: 'numbers-form'
      });
    }

    // 5) EMI ratio
    if (budget.income > 0 && budget.emiTotal > 0) {
      const r = pct(budget.emiTotal, budget.income);
      if (r > 40) {
        add({
          id: 'emi-high', tone: 'warn',
          title: 'EMIs take ' + Math.round(r) + '% of your income',
          body: 'Lenders prefer under 40%. Trimming ' + money(budget.emiTotal - budget.income * 0.4) + ' a month would bring you back in range.',
          action: 'Open loans', page: 'loans'
        });
      }
    }

    // 6) goals ka monthly need surplus se zyada
    if (goals.length) {
      const rows = goals.map((g) => window.FHGoals.compute(g, holdings, today));
      const need = rows.reduce((s, r) => s + (r.done ? 0 : r.monthly), 0);
      const surplus = Math.max(0, budget.savings);
      if (need > surplus && need > 0) {
        add({
          id: 'goal-short', tone: 'info',
          title: 'Goals need ' + money(need) + ' a month',
          body: 'Your surplus is ' + money(surplus) + ' — short by ' + money(need - surplus) + '.',
          action: 'Open goals', page: 'goals'
        });
      }
    }

    // 7) holdings kisi goal se juda nahi
    const linked = {};
    goals.forEach((g) => (g.links || []).forEach((l) => { linked[l.holdingId] = true; }));
    const unlinked = holdings.filter((h) => !linked[h.id]);
    if (unlinked.length) {
      const sum = window.FHInstruments.summary(unlinked).currentValue;
      add({
        id: 'unlinked', tone: 'info',
        title: money(sum) + ' is not linked to any goal',
        body: unlinked.length + ' holding' + (unlinked.length === 1 ? '' : 's') + ' have no goal attached, so their progress is invisible.',
        action: 'Open goals', page: 'goals'
      });
    }

    // 8) surplus pada hai, goal nahi
    if (!goals.length && budget.savings > 0) {
      add({
        id: 'idle', tone: 'info',
        title: money(budget.savings) + ' a month is idle',
        body: 'You save this every month but have no goal attached to it.',
        action: 'Add a goal', page: 'goals'
      });
    }

    // 9) maturity agle 30 din me
    const soon = window.FHReminders.build(today).filter((i) => i.kind === 'maturity' && i.days <= 30);
    if (soon.length) {
      const m = soon[0];
      add({
        id: 'maturity', tone: 'info',
        title: m.title + ' in ' + m.days + ' days',
        body: 'Decide now: renew it, move it to a goal, or use it to clear a loan.',
        action: 'Open holdings', page: 'holdings'
      });
    }

    // 10) mehnga loan
    const costly = loans.filter((l) => (Number(l.rate) || 0) >= 12);
    if (costly.length) {
      const l = costly[0];
      add({
        id: 'costly-loan', tone: 'info',
        title: l.name + ' costs ' + l.rate + '% a year',
        body: 'That is the most expensive money you hold. Prepaying it beats most investments.',
        action: 'Open loans', page: 'loans'
      });
    }

    // 11) sab theek
    if (!cards.length) {
      add({
        id: 'all-good', tone: 'good',
        title: 'Everything looks on track',
        body: 'Savings rate ' + (budget.rate === null ? '—' : Math.round(budget.rate) + '%') + ', goals funded, EMIs in range. Keep going.',
        action: 'See goals', page: 'goals'
      });
    }

    return pick(cards, dismissed);
  }

  function pick(cards, dismissed) {
    const now = Date.now();
    return cards
      .filter((c) => {
        const t = dismissed[c.id];
        return !t || (now - t) > MONTH_MS;
      })
      .slice(0, 3);
  }

  return { build };
})();
