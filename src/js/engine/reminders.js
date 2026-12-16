/* js/reminders.js — upcoming events (sab offline) */
window.FHReminders = (() => {
  const DAY = 86400000;

  const TAX_DATES = [
    { md: '06-15', label: 'Advance tax — 1st installment' },
    { md: '09-15', label: 'Advance tax — 2nd installment' },
    { md: '12-15', label: 'Advance tax — 3rd installment' },
    { md: '03-15', label: 'Advance tax — last installment' },
    { md: '07-31', label: 'ITR filing deadline' },
    { md: '12-31', label: 'Belated / revised ITR' }
  ];

  function startOfDay(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }

  function daysUntil(date, now) {
    return Math.round((startOfDay(date) - startOfDay(now)) / DAY);
  }

  function build(now) {
    const today = now || new Date();
    const items = [];
    const holdings = window.FHStore.instruments();
    const loans = window.FHStore.liabilities();
    const goals = window.FHStore.goals();

    // 1) holding maturity
    holdings.forEach((h) => {
      const r = window.FHInstruments.compute(h, today);
      if (r.manual || !r.maturityDate || r.matured) return;
      const d = daysUntil(r.maturityDate, today);
      if (d < 0 || d > 365) return;
      items.push({
        kind: 'maturity',
        title: (r.label || 'Holding') + ' matures',
        sub: window.FHFormat.money(r.currentValue),
        date: r.maturityDate,
        days: d
      });
    });

    // 2) yearly deposits (PPF / SSY) — anniversary of start date
    holdings.forEach((h) => {
      const t = window.FHInstruments.typeOf(h.type);
      if (t.kind !== 'yearly') return;
      const start = new Date(h.startDate + 'T00:00:00');
      if (isNaN(start.getTime())) return;
      let next = new Date(today.getFullYear(), start.getMonth(), start.getDate());
      if (next < startOfDay(today)) next = new Date(today.getFullYear() + 1, start.getMonth(), start.getDate());
      const d = daysUntil(next, today);
      if (d > 365) return;
      items.push({
        kind: 'deposit',
        title: (h.nickname || t.label) + ' yearly deposit',
        sub: window.FHFormat.money(Number(h.amount) || 0),
        date: next,
        days: d
      });
    });

    // 3) loan EMI — har mahine (due day, default 5)
    loans.forEach((l) => {
      const emi = Number(l.emi) || 0;
      if (emi <= 0) return;
      const dueDay = Math.min(28, Math.max(1, Number(l.emiDay) || 5));
      let next = new Date(today.getFullYear(), today.getMonth(), dueDay);
      if (next < startOfDay(today)) next = new Date(today.getFullYear(), today.getMonth() + 1, dueDay);
      items.push({
        kind: 'emi',
        title: (l.name || 'Loan') + ' EMI',
        sub: window.FHFormat.money(emi),
        date: next,
        days: daysUntil(next, today)
      });
    });

    // 4) goals target dates
    goals.forEach((g) => {
      if (!g.targetDate) return;
      const dt = new Date(g.targetDate + 'T00:00:00');
      if (isNaN(dt.getTime())) return;
      const d = daysUntil(dt, today);
      if (d < 0 || d > 365) return;
      items.push({
        kind: 'goal',
        title: g.name + ' target date',
        sub: window.FHFormat.money(Number(g.targetAmount) || 0),
        date: dt,
        days: d
      });
    });

    // 5) bills (due date, unpaid)
    if (window.FHBills && window.FHBills.items) {
      try {
        window.FHBills.items(today).forEach((c) => {
          if (c.status === 'paid') return;
          const d = Number(c.daysLeft);
          if (!isFinite(d) || d < 0 || d > 365) return;
          const amt = Number(c.amount) || 0;
          items.push({
            kind: 'bill',
            title: (c.bill && c.bill.name ? c.bill.name : 'Bill') + ' due',
            sub: amt > 0 ? window.FHFormat.money(amt) : 'Amount pending',
            date: c.dueDate,
            days: d
          });
        });
      } catch (e) {}
    }

    // 6) recurring deposits (RD) — monthly installment
    holdings.forEach((h) => {
      const t2 = window.FHInstruments.typeOf(h.type);
      if (t2.kind !== 'recurring') return;
      const start = new Date((h.startDate || '') + 'T00:00:00');
      if (isNaN(start.getTime())) return;
      const day = Math.min(28, Math.max(1, start.getDate()));
      let next = new Date(today.getFullYear(), today.getMonth(), day);
      if (next < startOfDay(today)) next = new Date(today.getFullYear(), today.getMonth() + 1, day);
      const d = daysUntil(next, today);
      if (d > 365) return;
      items.push({
        kind: 'installment',
        title: (h.nickname || t2.label) + ' monthly deposit',
        sub: window.FHFormat.money(Number(h.amount) || 0),
        date: next,
        days: d
      });
    });

    // 7) tax dates
    const year = today.getFullYear();
    [year, year + 1].forEach((y) => {
      TAX_DATES.forEach((t) => {
        const parts = t.md.split('-').map(Number);
        const dt = new Date(y, parts[0] - 1, parts[1]);
        const d = daysUntil(dt, today);
        if (d < 0 || d > 365) return;
        items.push({ kind: 'tax', title: t.label, sub: 'Tax deadline', date: dt, days: d });
      });
    });

    // bills: waiting for amount + due soon
    if (window.FHBills) {
      try {
        window.FHBills.upcoming(today, 5).forEach((b) => items.push(b));
      } catch (e) {}
    }

    items.sort((a, b) => a.days - b.days);
    // duplicate hatao (same title + same date)
    const seen = new Set();
    const unique = items.filter((it) => {
      const key = it.title + '|' + (it.date ? new Date(it.date).toISOString().slice(0, 10) : '');
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    return unique;
  }

  function summary(now, withinDays) {
    const list = build(now);
    const limit = withinDays || 30;
    const soon = list.filter((i) => i.days <= limit);
    return { all: list, soon, next: list[0] || null, count: soon.length };
  }

  return { build, summary };
})();
