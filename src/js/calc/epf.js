/* js/calc/epf.js */
window.FHRegisterTool({
  id: 'epf',
  rank: 1,
  name: 'EPF Calculator',
  shortLabel: 'EPF',
  category: 'Salary',
  tag: 'PF Growth',
  subtitle: 'EPF corpus growth with employee & employer share',
  keywords: ['epf', 'pf', 'provident fund', 'employer contribution', 'pf ka paisa', 'naukri ka pf'],
  defaultPinned: false,
  isNew: true,
  ratesNeeded: true,
  tileBg: '#e8effa',
  tileFg: '#2563eb',
  iconSVG: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V8l8-4 8 4v13"/><path d="M9.5 12h7"/><path d="M9.5 16h7"/></svg>`,
  presets: [
    { label: '₹25k Basic · 10Y', values: { basic: 25000, empPct: 12, rate: 8.25, years: 10 } },
    { label: '₹40k Basic · 15Y', values: { basic: 40000, empPct: 12, rate: 8.25, years: 15 } },
    { label: '₹60k Basic · 20Y', values: { basic: 60000, empPct: 12, rate: 8.25, years: 20 } }
  ],
  fields: [
    { key: 'basic', label: 'Monthly Basic + DA (₹)', min: 5000, max: 500000, step: 1000, default: 30000 },
    { key: 'empPct', label: 'Employee PF Share (%)', min: 12, max: 100, step: 1, default: 12 },
    { key: 'rate', label: 'EPF Interest Rate (% p.a.)', min: 5, max: 12, step: 0.05, default: 8.25 },
    { key: 'years', label: 'Tenure (Years)', min: 1, max: 40, step: 1, default: 15 }
  ],
  calc(v) {
    const basic = Math.max(0, Number(v.basic) || 0);
    const empPct = Math.max(0, Number(v.empPct) || 0);
    const rate = Math.max(0, Number(v.rate) || 0);
    const years = Math.max(1, Number(v.years) || 1);

    const erEpfPct = 3.67;
    const monthlyTotal = (basic * (empPct + erEpfPct)) / 100;
    const months = years * 12;
    const r = rate / 12 / 100;

    let balance = 0;
    for (let i = 0; i < months; i++) {
      balance = (balance + monthlyTotal) * (1 + r);
    }
    const invested = monthlyTotal * months;
    const interest = Math.max(0, balance - invested);

    const f = window.FHFormat;
    return {
      heroLabel: 'Estimated EPF Corpus',
      heroValue: f.money(balance),
      metrics: [
        { label: 'Total PF Contribution', value: f.money(invested) },
        { label: 'Interest Earned', value: f.money(interest) }
      ],
      chartHTML: window.FHCharts.donutSVG([
        { label: 'Contribution', value: invested, color: '#2563eb' },
        { label: 'Interest', value: interest, color: '#10b981' }
      ]),
      copyText: [
        `HISU — EPF Calculator`,
        `Basic+DA: ${f.money(basic)} | Rate: ${rate}% | Tenure: ${years} yrs`,
        `Total PF Contribution: ${f.money(invested)}`,
        `Interest Earned: ${f.money(interest)}`,
        `Estimated EPF Corpus: ${f.money(balance)}`
      ].join('\n')
    };
  }
});