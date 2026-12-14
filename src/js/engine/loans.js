/* js/loans.js — loans, EMI aur unlinked holdings ka interest */
window.FHLoans = (() => {
  const TYPES = [
    { id: 'home-loan',     label: 'Home loan' },
    { id: 'car-loan',      label: 'Car / vehicle loan' },
    { id: 'personal-loan', label: 'Personal loan' },
    { id: 'education-loan', label: 'Education loan' },
    { id: 'credit-card',   label: 'Credit card' },
    { id: 'other',         label: 'Other loan' }
  ];

  function typeOf(id) { return TYPES.filter((t) => t.id === id)[0] || TYPES[5]; }

  function emiFor(principal, rate, months) {
    const r = rate / 1200;
    if (principal <= 0 || months <= 0) return 0;
    if (r === 0) return principal / months;
    const f = Math.pow(1 + r, months);
    return (principal * r * f) / (f - 1);
  }

  function monthsBetween(from, to) {
    let m = (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth());
    if (to.getDate() < from.getDate()) m -= 1;
    return Math.max(0, m);
  }

  // loan ka schedule: kitni EMI ho gayi, aaj outstanding kitna, kitna interest diya
  function schedule(loan, now) {
    const today = now || new Date();
    const principal = Math.max(0, Number(loan.principal) || 0);
    const rate = Math.max(0, Number(loan.rate) || 0);
    const months = Math.max(1, Number(loan.tenureMonths) || 0);
    const auto = loan.trackMode !== 'manual' && principal > 0 && months > 0;

    const emi = Number(loan.emi) > 0 ? Number(loan.emi) : (auto ? emiFor(principal, rate, months) : 0);

    if (!auto) {
      return {
        auto: false,
        emi,
        outstanding: Math.max(0, Number(loan.outstanding) || 0),
        monthsPaid: 0,
        totalMonths: months,
        interestPaid: 0,
        payoffDate: null,
        progress: 0,
        correctedOn: loan.balanceUpdatedOn || null
      };
    }

    const first = loan.firstEmiDate ? new Date(loan.firstEmiDate + 'T00:00:00') : null;
    const paid = first ? Math.min(months, monthsBetween(first, today) + 1) : 0;
    const r = rate / 1200;
    const f = Math.pow(1 + r, paid);
    const outstanding = r === 0
      ? Math.max(0, principal - emi * paid)
      : Math.max(0, principal * f - emi * ((f - 1) / r));
    const principalPaid = Math.max(0, principal - outstanding);
    const interestPaid = Math.max(0, emi * paid - principalPaid);

    const payoff = first ? new Date(first.getTime()) : null;
    if (payoff) payoff.setMonth(payoff.getMonth() + (months - 1));

    // agar user ne balance correct kiya hai to wahi dikhao
    const corrected = Number(loan.balanceOverride) >= 0 && loan.balanceUpdatedOn;
    const shown = corrected ? Number(loan.balanceOverride) : outstanding;

    return {
      auto: true,
      emi,
      outstanding: Math.max(0, shown),
      computed: outstanding,
      monthsPaid: paid,
      totalMonths: months,
      interestPaid,
      payoffDate: payoff,
      progress: months > 0 ? Math.min(100, (paid / months) * 100) : 0,
      correctedOn: corrected ? loan.balanceUpdatedOn : null
    };
  }

  function emiTotal(loans) {
    return (loans || []).reduce((s, l) => s + (Number(l.emi) || 0), 0);
  }

  function outstandingTotal(loans) {
    return (loans || []).reduce((s, l) => s + (Number(l.outstanding) || 0), 0);
  }

  // sirf wo hissa income banta hai jo kisi goal se link nahi hai
  function unlinkedInterest(holdings, goals, now) {
    const allocated = {};
    (goals || []).forEach((g) => (g.links || []).forEach((l) => {
      allocated[l.holdingId] = (allocated[l.holdingId] || 0) + (Number(l.pct) || 0);
    }));

    const rows = [];
    (holdings || []).forEach((h) => {
      const usedPct = Math.min(100, allocated[h.id] || 0);
      const freePct = Math.max(0, 100 - usedPct);
      if (freePct <= 0) return;

      const r = window.FHInstruments.compute(h, now);
      if (r.manual || !r.rate) return;

      const annual = (r.currentValue * r.rate * freePct) / 10000;   // value x rate% x free share
      if (annual <= 0) return;
      rows.push({
        holding: h,
        label: r.label,
        rate: r.rate,
        value: r.currentValue,
        freePct,
        annual,
        monthly: annual / 12
      });
    });

    const annualTotal = rows.reduce((s, r) => s + r.annual, 0);
    return { rows, annual: annualTotal, monthly: annualTotal / 12 };
  }

  // property ka equity = uski value − uspar ka loan
  function propertyEquity(holdings, loans, now) {
    const byId = {};
    (holdings || []).forEach((h) => { byId[h.id] = window.FHInstruments.compute(h, now); });
    const rows = [];
    (loans || []).forEach((l) => {
      if (!l.linkedHoldingId || !byId[l.linkedHoldingId]) return;
      const h = byId[l.linkedHoldingId];
      const out = Number(l.outstanding) || 0;
      rows.push({ loan: l, property: h, value: h.currentValue, outstanding: out, equity: h.currentValue - out });
    });
    return rows;
  }

  return { TYPES, typeOf, emiFor, schedule, emiTotal, outstandingTotal, unlinkedInterest, propertyEquity };
})();
