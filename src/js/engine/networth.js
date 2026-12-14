/* js/networth.js — assets minus liabilities */
window.FHNetWorth = (() => {
  const TYPES = [
    { id: 'home-loan',     label: 'Home loan' },
    { id: 'car-loan',      label: 'Car / vehicle loan' },
    { id: 'personal-loan', label: 'Personal loan' },
    { id: 'credit-card',   label: 'Credit card' },
    { id: 'other',         label: 'Other liability' }
  ];

  function typeOf(id) { return TYPES.filter((t) => t.id === id)[0] || TYPES[4]; }

  function compute(holdings, liabilities, now) {
    const rows = (holdings || []).map((h) => window.FHInstruments.compute(h, now));

    const assetsTotal = rows.reduce((s, r) => s + r.currentValue, 0);
    const investedTotal = rows.reduce((s, r) => s + r.invested, 0);

    // assets by type
    const byType = {};
    rows.forEach((r) => { byType[r.type.label] = (byType[r.type.label] || 0) + r.currentValue; });
    const assetRows = Object.keys(byType).map((k) => ({ label: k, value: byType[k] }))
      .sort((a, b) => b.value - a.value);

    const liabRows = (liabilities || []).map((l) => {
      const s = window.FHLoans ? window.FHLoans.schedule(l, now) : null;
      return {
        item: l,
        type: typeOf(l.type),
        outstanding: s ? s.outstanding : Math.max(0, Number(l.outstanding) || 0),
        emi: s ? s.emi : Math.max(0, Number(l.emi) || 0),
        rate: Number(l.rate) || 0,
        schedule: s
      };
    });

    const debtTotal = liabRows.reduce((s, r) => s + r.outstanding, 0);
    const emiTotal = liabRows.reduce((s, r) => s + r.emi, 0);
    const netWorth = assetsTotal - debtTotal;
    const debtRatio = assetsTotal > 0 ? (debtTotal / assetsTotal) * 100 : 0;

    return {
      assetRows,
      liabRows,
      assetsTotal,
      investedTotal,
      debtTotal,
      emiTotal,
      netWorth,
      debtRatio
    };
  }

  return { TYPES, typeOf, compute };
})();
