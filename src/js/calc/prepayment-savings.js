/* js/calc/prepayment-savings.js */
window.FHRegisterTool({
  id: 'prepayment-savings',
  name: 'Prepayment Savings Calculator',
  shortLabel: 'Prepayment',
  category: 'Loan',
  rank: 3,
  tag: 'Loan',
  subtitle: 'Interest saved by paying extra every month',
  keywords: ['prepayment', 'part payment', 'extra emi', 'interest saved', 'loan jaldi', 'prepay'],
  isNew: true,
  tileBg: '#faeee0',
  tileFg: '#b45309',
  iconSVG: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 4v18"/><path d="M19 8l-6-4-6 4"/><path d="M5 22h16"/></svg>`,
  presets: [
    { label: '₹20L · +₹5k', values: { principal: 2000000, rate: 9, years: 20, extra: 5000 } },
    { label: '₹50L · +₹10k', values: { principal: 5000000, rate: 8.5, years: 25, extra: 10000 } },
    { label: '₹10L · +₹3k', values: { principal: 1000000, rate: 10, years: 15, extra: 3000 } }
  ],
  fields: [
    { key: 'principal', label: 'Loan Amount (₹)', min: 100000, max: 20000000, step: 50000, default: 2000000 },
    { key: 'rate', label: 'Interest Rate (% p.a.)', min: 6, max: 20, step: 0.25, default: 9 },
    { key: 'years', label: 'Tenure (Years)', min: 1, max: 30, step: 1, default: 20 },
    { key: 'extra', label: 'Extra Payment (₹/month)', min: 0, max: 200000, step: 1000, default: 5000 }
  ],
  calc(v) {
    const f = window.FHFormat;
    const P = Math.max(0, Number(v.principal) || 0);
    const rate = Math.max(0, Number(v.rate) || 0);
    const years = Math.max(1, Number(v.years) || 1);
    const extra = Math.max(0, Number(v.extra) || 0);
    const r = rate / 1200;
    const n = years * 12;
    const emi = r === 0 ? P / n : P * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1);

    function schedule(pay) {
      let bal = P, months = 0, paid = 0;
      while (bal > 0 && months < 1200) {
        const interest = bal * r;
        let principalPart = pay - interest;
        if (principalPart <= 0) return { months: 1200, paid: Infinity };
        if (principalPart > bal) principalPart = bal;
        bal -= principalPart;
        paid += pay;
        months++;
      }
      return { months, paid };
    }

    const base = schedule(emi);
    const fast = schedule(emi + extra);
    const interestBase = Math.max(0, base.paid - P);
    const interestFast = Math.max(0, fast.paid - P);
    const saved = Math.max(0, interestBase - interestFast);
    const monthsSaved = Math.max(0, base.months - fast.months);

    return {
      heroLabel: 'Total Interest Saved',
      heroValue: f.money(saved),
      metrics: [
        { label: 'Loan closes earlier by', value: `${monthsSaved} months` },
        { label: 'New tenure', value: `${Math.floor(fast.months / 12)}y ${fast.months % 12}m` },
        { label: 'Interest without prepay', value: f.money(interestBase) },
        { label: 'Interest with prepay', value: f.money(interestFast) }
      ],
      chartHTML: window.FHCharts.donutSVG([
        { label: 'Interest saved', value: saved, color: '#10b981' },
        { label: 'Interest still paid', value: interestFast, color: '#b45309' }
      ]),
      copyText: [
        'HISU — Prepayment Savings',
        `Loan: ${f.money(P)} @ ${rate}% for ${years} yrs`,
        `EMI: ${f.money(emi)} | Extra: ${f.money(extra)}/month`,
        `Interest saved: ${f.money(saved)}`,
        `Loan ends ${monthsSaved} months earlier`
      ].join('\n')
    };
  }
});
