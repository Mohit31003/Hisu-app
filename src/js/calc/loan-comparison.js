/* js/calc/loan-comparison.js */
window.FHRegisterTool({
  id: 'loan-comparison',
  name: 'Loan Comparison Calculator',
  shortLabel: 'Compare Loans',
  category: 'Loan',
  rank: 4,
  tag: 'Loan',
  subtitle: 'Compare two loans and find the cheaper one',
  keywords: ['loan comparison', 'compare loan', 'kaunsa loan', 'two loans', 'balance transfer', 'sasta loan'],
  isNew: true,
  tileBg: '#faeee0',
  tileFg: '#b45309',
  iconSVG: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5H4v4"/><path d="M4 5l6 6"/><path d="M18 21h4v-4"/><path d="M22 21l-6-6"/><path d="M4 13v4"/><path d="M22 9V5"/></svg>`,
  presets: [
    { label: '₹10L · 9% vs 8.5%', values: { amount: 1000000, rateA: 9, yearsA: 20, rateB: 8.5, yearsB: 20 } },
    { label: '₹30L · 20Y vs 15Y', values: { amount: 3000000, rateA: 9, yearsA: 20, rateB: 9, yearsB: 15 } },
    { label: '₹5L · 12% vs 10%', values: { amount: 500000, rateA: 12, yearsA: 5, rateB: 10, yearsB: 5 } }
  ],
  fields: [
    { key: 'amount', label: 'Loan Amount (₹)', min: 50000, max: 20000000, step: 50000, default: 1000000 },
    { key: 'rateA', label: 'Loan A — Rate (%)', min: 6, max: 24, step: 0.25, default: 9 },
    { key: 'yearsA', label: 'Loan A — Tenure (Years)', min: 1, max: 30, step: 1, default: 20 },
    { key: 'rateB', label: 'Loan B — Rate (%)', min: 6, max: 24, step: 0.25, default: 8.5 },
    { key: 'yearsB', label: 'Loan B — Tenure (Years)', min: 1, max: 30, step: 1, default: 20 }
  ],
  calc(v) {
    const f = window.FHFormat;
    const P = Math.max(0, Number(v.amount) || 0);

    function plan(rate, years) {
      const r = Math.max(0, Number(rate) || 0) / 1200;
      const n = Math.max(1, Number(years) || 1) * 12;
      const emi = r === 0 ? P / n : P * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1);
      const total = emi * n;
      return { emi, total, interest: Math.max(0, total - P) };
    }

    const a = plan(v.rateA, v.yearsA);
    const b = plan(v.rateB, v.yearsB);
    const diff = Math.abs(a.total - b.total);
    const cheaper = a.total <= b.total ? 'Loan A' : 'Loan B';

    return {
      heroLabel: 'Cheaper Option',
      heroValue: `${cheaper} — ${f.money(diff)} less`,
      metrics: [
        { label: 'A EMI', value: f.money(a.emi) },
        { label: 'B EMI', value: f.money(b.emi) },
        { label: 'A total interest', value: f.money(a.interest) },
        { label: 'B total interest', value: f.money(b.interest) }
      ],
      chartHTML: window.FHCharts.donutSVG([
        { label: 'A total payment', value: a.total, color: '#b45309' },
        { label: 'B total payment', value: b.total, color: '#10b981' }
      ]),
      copyText: [
        'HISU — Loan Comparison',
        `Amount: ${f.money(P)}`,
        `Loan A: ${v.rateA}% for ${v.yearsA} yrs → EMI ${f.money(a.emi)}`,
        `Loan B: ${v.rateB}% for ${v.yearsB} yrs → EMI ${f.money(b.emi)}`,
        `Cheaper: ${cheaper} by ${f.money(diff)}`
      ].join('\n')
    };
  }
});
