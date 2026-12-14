/* js/instruments.js — current value nikalne ka engine (sab offline) */
window.FHInstruments = (() => {
  const DAY = 86400000;

  function typeOf(id) {
    return (window.FHInstrumentTypes || []).find((t) => t.id === id) || window.FHInstrumentTypes[0];
  }

  function rateFor(inst) {
    const t = typeOf(inst.type);
    if (inst.rate && Number(inst.rate) > 0) return Number(inst.rate);
    if (window.FHRates && t.rateKey) return window.FHRates.get(t.rateKey, t.defaultRate);
    return t.defaultRate;
  }

  function parseDate(s) {
    const d = new Date(s + 'T00:00:00');
    return isNaN(d.getTime()) ? new Date() : d;
  }

  function compute(inst, now) {
    const today = now || new Date();
    const t = typeOf(inst.type);
    const start = parseDate(inst.startDate);
    const rate = rateFor(inst);
    const tenureYears = Number(inst.tenureYears) > 0 ? Number(inst.tenureYears) : t.tenureYears;
    const amount = Math.max(0, Number(inst.amount) || 0);

    if (t.kind === 'cash') {
      const bal = Math.max(0, Number(inst.amount) || 0);
      return {
        type: t,
        label: inst.nickname || t.label,
        rate: 0,
        amount: bal,
        invested: bal,
        currentValue: bal,
        interest: 0,
        gain: 0,
        cash: true,
        manual: false,
        maturityDate: null,
        daysLeft: 0,
        matured: false,
        progress: 0
      };
    }

    if (t.kind === 'market') {
      const qty = Math.max(0, Number(inst.qty) || 0);
      const avg = Math.max(0, Number(inst.avgPrice) || 0);
      const cur = Number(inst.currentPrice) > 0 ? Number(inst.currentPrice) : avg;
      const invested = qty * avg;
      const currentValue = qty * cur;
      const gain = currentValue - invested;
      return {
        type: t,
        label: inst.nickname || t.label,
        rate: 0,
        amount: invested,
        invested,
        currentValue,
        interest: Math.max(0, gain),
        gain,
        manual: false,
        market: true,
        qty,
        avgPrice: avg,
        currentPrice: cur,
        priceAsOf: inst.priceAsOf || null,
        maturityDate: null,
        daysLeft: 0,
        matured: false,
        progress: 0
      };
    }

    if (t.kind === 'manual') {
      const purchase = Math.max(0, Number(inst.amount) || 0);
      const current = Number(inst.currentValue) > 0 ? Number(inst.currentValue) : purchase;
      return {
        type: t,
        label: inst.nickname || t.label,
        rate: 0,
        amount: purchase,
        invested: purchase,
        currentValue: current,
        interest: Math.max(0, current - purchase),
        gain: current - purchase,
        manual: true,
        maturityDate: null,
        daysLeft: 0,
        matured: false,
        progress: 0
      };
    }

    const maturityDate = new Date(start.getTime());
    const wholeYears = Math.floor(tenureYears);
    const extraMonths = Math.round((tenureYears - wholeYears) * 12);
    maturityDate.setFullYear(maturityDate.getFullYear() + wholeYears);
    maturityDate.setMonth(maturityDate.getMonth() + extraMonths);
    const elapsedDays = Math.max(0, (today - start) / DAY);
    const tenureDays = tenureYears * 365.25;
    const cappedDays = Math.min(elapsedDays, tenureDays);
    const matured = elapsedDays >= tenureDays;
    const daysLeft = Math.max(0, Math.ceil((maturityDate - today) / DAY));
    const progress = Math.max(0, Math.min(100, (cappedDays / tenureDays) * 100));

    let invested = 0;
    let currentValue = 0;
    let payoutReceived = 0;

    if (t.kind === 'lumpsum') {
      const n = Number(inst.compounding) || t.compounding || 1;
      const yrs = cappedDays / 365.25;
      invested = amount;
      currentValue = amount * Math.pow(1 + rate / (100 * n), n * yrs);

    } else if (t.kind === 'recurring') {
      // mahine calendar se ginte hain (30.44 din se nahi) — warna ek installment kam pad jati hai
      const tenureMonths = Math.round(tenureYears * 12);
      let elapsedMonths = (today.getFullYear() - start.getFullYear()) * 12 + (today.getMonth() - start.getMonth());
      if (today.getDate() < start.getDate()) elapsedMonths -= 1;
      elapsedMonths = Math.max(0, elapsedMonths) + 1;   // pehli installment start par hi
      const months = Math.min(elapsedMonths, tenureMonths);
      const quarterly = rate / 400;
      invested = amount * months;
      let v = 0;
      for (let k = 1; k <= months; k++) {
        const quartersHeld = (months - k + 1) / 3;
        v += amount * Math.pow(1 + quarterly, quartersHeld);
      }
      currentValue = v;

    } else if (t.kind === 'yearly') {
      const years = Math.min(Math.floor(cappedDays / 365.25), Math.round(tenureYears));
      let bal = 0;
      for (let y = 1; y <= years; y++) bal = (bal + amount) * (1 + rate / 100);
      invested = amount * years;
      currentValue = bal;

    } else { // payout schemes — interest is paid out every quarter, so balance stays at principal
      const yrs = cappedDays / 365.25;
      invested = amount;
      currentValue = amount;
      payoutReceived = (amount * rate / 100) * yrs;
    }

    return {
      type: t,
      label: inst.nickname || t.label,
      rate,
      amount,
      invested,
      currentValue,
      interest: Math.max(0, currentValue - invested),
      gain: currentValue - invested,
      payoutReceived: typeof payoutReceived === 'number' ? payoutReceived : 0,
      maturityDate,
      daysLeft,
      matured,
      progress
    };
  }

  function summary(list, now) {
    const rows = (list || []).map((i) => compute(i, now));
    const invested = rows.reduce((s, r) => s + r.invested, 0);
    const currentValue = rows.reduce((s, r) => s + r.currentValue, 0);
    const upcoming = rows
      .filter((r) => !r.manual && !r.matured)
      .sort((a, b) => a.daysLeft - b.daysLeft)[0] || null;
    const gain = currentValue - invested;
    const gainPct = invested > 0 ? (gain / invested) * 100 : 0;
    return { rows, invested, currentValue, interest: Math.max(0, gain), gain, gainPct, upcoming };
  }

  // CAGR: invested se aaj tak, saalana
  function cagr(invested, current, startDate, now) {
    if (!(invested > 0) || !(current > 0) || !startDate) return null;
    const start = new Date(startDate + 'T00:00:00');
    if (isNaN(start.getTime())) return null;
    const years = ((now || new Date()) - start) / (365.25 * 86400000);
    if (years < 0.08) return null;
    return (Math.pow(current / invested, 1 / years) - 1) * 100;
  }

  // XIRR: cashflows par Newton's method
  function xirr(flows, guess) {
    let rate = typeof guess === 'number' ? guess : 0.1;
    for (let i = 0; i < 60; i += 1) {
      let npv = 0;
      let d = 0;
      flows.forEach((f) => {
        const years = (f.date - flows[0].date) / (365.25 * 86400000);
        const base = Math.pow(1 + rate, years);
        npv += f.amount / base;
        d += (-years * f.amount) / (base * (1 + rate));
      });
      if (Math.abs(npv) < 1) break;
      if (!d) break;
      const next = rate - npv / d;
      if (!isFinite(next)) break;
      rate = next;
    }
    return isFinite(rate) ? rate * 100 : null;
  }

  function portfolioXirr(holdings, now) {
    const today = now || new Date();
    const flows = [];
    (holdings || []).forEach((h) => {
      const r = compute(h, today);
      if (!(r.invested > 0)) return;
      const start = h.startDate ? new Date(h.startDate + 'T00:00:00') : null;
      if (!start || isNaN(start.getTime())) return;
      flows.push({ date: start, amount: -r.invested });
    });
    if (!flows.length) return null;
    const total = (holdings || []).reduce((s, h) => s + compute(h, today).currentValue, 0);
    flows.push({ date: today, amount: total });
    flows.sort((a, b) => a.date - b.date);
    if (flows.length < 2) return null;
    if ((flows[flows.length - 1].date - flows[0].date) < 30 * 86400000) return null;
    const v = xirr(flows);
    if (v === null || !isFinite(v) || v < -99 || v > 200) return null;
    return v;
  }

  return { typeOf, rateFor, compute, summary, cagr, xirr, portfolioXirr };
})();
