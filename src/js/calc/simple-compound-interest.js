/* js/calc/simple-compound-interest.js */
window.FHRegisterTool({
  id: 'simple-compound-interest',
  name: 'Simple & Compound Interest Calculator',
  shortLabel: 'Interest',
  category: 'Savings',
  rank: 10,
  tag: 'Basics',
  subtitle: 'Difference between simple and compound interest',
  keywords: ['simple interest', 'compound interest', 'byaj', 'interest calculator', 'chakravriddhi', 'sadharan byaj'],
  isNew: true,
  tileBg: '#e6f4f1',
  tileFg: '#0f766e',
  iconSVG: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="13" cy="13" r="9"/><path d="M9 9l8 8"/><path d="M9 17l8-8"/></svg>`,
  modes: [
    { label: 'Compound', value: 'compound' },
    { label: 'Simple', value: 'simple' }
  ],
  presets: [
    { label: '₹1L · 8% · 5Y', values: { principal: 100000, rate: 8, years: 5 } },
    { label: '₹5L · 7% · 10Y', values: { principal: 500000, rate: 7, years: 10 } },
    { label: '₹50k · 10% · 3Y', values: { principal: 50000, rate: 10, years: 3 } }
  ],
  fields: [
    { key: 'principal', label: 'Amount (₹)', min: 1000, max: 10000000, step: 1000, default: 100000 },
    { key: 'rate', label: 'Interest Rate (% p.a.)', min: 1, max: 30, step: 0.25, default: 8 },
    { key: 'years', label: 'Time (Years)', min: 1, max: 40, step: 1, default: 5 }
  ],
  calc(v) {
    const f = window.FHFormat;
    const P = Math.max(0, Number(v.principal) || 0);
    const rate = Math.max(0, Number(v.rate) || 0);
    const years = Math.max(0, Number(v.years) || 0);
    const isCompound = v.mode !== 'simple';

    const amount = isCompound ? P * Math.pow(1 + rate / 100, years) : P * (1 + rate * years / 100);
    const interest = Math.max(0, amount - P);
    const growth = P > 0 ? (interest / P) * 100 : 0;

    return {
      heroLabel: isCompound ? 'Compound Maturity Amount' : 'Simple Interest Amount',
      heroValue: f.money(amount),
      metrics: [
        { label: 'Interest earned', value: f.money(interest) },
        { label: 'Total growth', value: `${growth.toFixed(1)}%` }
      ],
      chartHTML: window.FHCharts.donutSVG([
        { label: 'Principal', value: P, color: '#3b82f6' },
        { label: 'Interest', value: interest, color: '#0f766e' }
      ]),
      copyText: [
        `HISU — ${isCompound ? 'Compound' : 'Simple'} Interest`,
        `Amount: ${f.money(P)} | Rate: ${rate}% | Time: ${years} yrs`,
        `Interest: ${f.money(interest)}`,
        `Maturity: ${f.money(amount)}`
      ].join('\n')
    };
  }
});
