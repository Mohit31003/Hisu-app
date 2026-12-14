/* js/compare.js — investment options ka post-tax comparison (sab offline) */
window.FHCompare = (() => {
  const TYPES = [
    { id: 'fd',     label: 'Fixed Deposit',      mode: 'lumpsum', kind: 'compound', n: 4, tax: 'slab',   rateKey: 'savings.fd.rate',   rate: 7.25, years: 5 },
    { id: 'rd',     label: 'Recurring Deposit',  mode: 'monthly', kind: 'annuity',  n: 4, tax: 'slab',   rateKey: 'savings.rd.rate',   rate: 7.0,  years: 5 },
    { id: 'ppf',    label: 'PPF',                mode: 'lumpsum', kind: 'compound', n: 1, tax: 'free',   rateKey: 'savings.ppf.rate',  rate: 7.1,  years: 15 },
    { id: 'ssy',    label: 'Sukanya Samriddhi',  mode: 'lumpsum', kind: 'compound', n: 1, tax: 'free',   rateKey: 'savings.ssy.rate',  rate: 8.2,  years: 21 },
    { id: 'nsc',    label: 'NSC',                mode: 'lumpsum', kind: 'compound', n: 1, tax: 'slab',   rateKey: 'savings.nsc.rate',  rate: 7.7,  years: 5 },
    { id: 'kvp',    label: 'KVP',                mode: 'lumpsum', kind: 'compound', n: 1, tax: 'slab',   rateKey: 'savings.kvp.rate',  rate: 7.5,  years: 10 },
    { id: 'scss',   label: 'SCSS',               mode: 'lumpsum', kind: 'payout',   n: 1, tax: 'slab',   rateKey: 'savings.scss.rate', rate: 8.2,  years: 5 },
    { id: 'mis',    label: 'Post Office MIS',    mode: 'lumpsum', kind: 'payout',   n: 1, tax: 'slab',   rateKey: 'savings.mis.rate',  rate: 7.4,  years: 5 },
    { id: 'elss',   label: 'ELSS (equity MF)',   mode: 'lumpsum', kind: 'compound', n: 1, tax: 'equity', rate: 12,   years: 10 },
    { id: 'sip',    label: 'SIP (equity MF)',    mode: 'monthly', kind: 'annuity',  n: 12, tax: 'equity', rate: 12,   years: 10 },
    { id: 'lumpsum', label: 'Lumpsum (equity)',  mode: 'lumpsum', kind: 'compound', n: 1, tax: 'equity', rate: 12,   years: 10 }
  ];

  const EQUITY_EXEMPTION = 125000;   // LTCG exemption
  const EQUITY_RATE = 0.125;         // LTCG rate

  function typeOf(id) {
    return TYPES.find((t) => t.id === id) || TYPES[0];
  }

  function defaultRate(t) {
    if (t.rateKey && window.FHRates) return window.FHRates.get(t.rateKey, t.rate);
    return t.rate;
  }

  function project(opt, ctx) {
    const t = typeOf(opt.type);
    const amount = Math.max(0, Number(opt.amount) || 0);
    const rate = Math.max(0, Number(opt.rate) || 0);
    const years = Math.max(0.5, Number(opt.years) || 1);
    const slab = Math.max(0, Number(ctx.slab) || 0) / 100;
    const inflation = Math.max(0, Number(ctx.inflation) || 0) / 100;

    let invested = 0;
    let maturity = 0;

    if (t.mode === 'monthly') {
      const months = Math.round(years * 12);
      const i = rate / 1200;
      invested = amount * months;
      if (t.kind === 'annuity') {
        maturity = i === 0 ? invested : amount * (((Math.pow(1 + i, months) - 1) / i) * (1 + i));
      } else {
        maturity = invested;
      }
    } else {
      invested = amount;
      if (t.kind === 'compound') {
        const n = t.n || 1;
        maturity = amount * Math.pow(1 + rate / (100 * n), n * years);
      } else if (t.kind === 'payout') {
        maturity = amount + (amount * rate / 100) * years;
      } else {
        maturity = amount * Math.pow(1 + rate / 100, years);
      }
    }

    const gain = Math.max(0, maturity - invested);
    let tax = 0;
    if (t.tax === 'slab') tax = gain * slab;
    else if (t.tax === 'equity') tax = Math.max(0, gain - EQUITY_EXEMPTION) * EQUITY_RATE;

    const postTax = Math.max(0, maturity - tax);
    const realValue = postTax / Math.pow(1 + inflation, years);
    const cagr = invested > 0 ? (Math.pow(postTax / invested, 1 / years) - 1) * 100 : 0;

    return {
      type: t,
      label: t.label,
      invested,
      maturity,
      gain,
      tax,
      postTax,
      realValue,
      cagr,
      years
    };
  }

  function run(options, ctx) {
    const rows = (options || []).map((o) => project(o, ctx));
    const best = rows.slice().sort((a, b) => b.cagr - a.cagr)[0] || null;
    const worst = rows.slice().sort((a, b) => a.cagr - b.cagr)[0] || null;
    const spread = best && worst ? Math.abs(best.postTax - worst.postTax) : 0;
    return { rows, best, worst, spread };
  }

  return { TYPES, typeOf, defaultRate, project, run };
})();
