/* js/budget.js — budget ka poora hisaab (manual + auto) */
window.FHBudget = (() => {
  function totals(now) {
    const lines = window.FHStore.lines();
    const loans = window.FHStore.liabilities();
    const holdings = window.FHStore.instruments();
    const goals = window.FHStore.goals();

    const manualIncome = (lines.income || []).reduce((s, l) => s + (Number(l.amount) || 0), 0);
    const manualExpense = (lines.expense || []).reduce((s, l) => s + (Number(l.amount) || 0), 0);
    const manualEssentials = (lines.expense || [])
      .filter((l) => l.essential)
      .reduce((s, l) => s + (Number(l.amount) || 0), 0);

    // har loan ki apni EMI line
    const emiRows = (loans || [])
      .map((l) => {
        const s = window.FHLoans ? window.FHLoans.schedule(l, now) : null;
        return { id: l.id, label: l.name || 'Loan', amount: s ? s.emi : (Number(l.emi) || 0) };
      })
      .filter((r) => r.amount > 0);
    const emiTotal = emiRows.reduce((s, r) => s + r.amount, 0);

    // har unlinked holding ka apna interest line
    const interest = window.FHLoans.unlinkedInterest(holdings, goals, now);
    const interestRows = interest.rows.map((r) => ({ id: r.holding.id, label: r.label, amount: r.monthly, freePct: r.freePct }));
    const interestTotal = interestRows.reduce((s, r) => s + r.amount, 0);

    const income = manualIncome + interestTotal;
    const expense = manualExpense + emiTotal;
    const essentials = manualEssentials + emiTotal;

    return {
      manualIncome,
      manualExpense,
      emiRows,
      emiTotal,
      interestRows,
      interestTotal,
      income,
      expense,
      essentials,
      savings: income - expense,
      rate: income > 0 ? ((income - expense) / income) * 100 : null,
      wants: Math.max(0, expense - essentials)
    };
  }

  // profile ko live rakho (dashboard aur tools isi ko padhte hain)
  function syncProfile(now) {
    const t = totals(now);
    window.FHStore.setProfile({ income: Math.round(t.income), expense: Math.round(t.expense) });
    return t;
  }

  return { totals, syncProfile };
})();
