/* js/calc/rd.js */
window.FHRegisterTool({
  id: 'rd',
  name: 'RD Calculator',
  shortLabel: 'RD',
  rank: 2,
  category: 'Savings',
  tag: 'Monthly',
  subtitle: 'Recurring Deposit maturity value',
  keywords: ['rd', 'recurring deposit', 'monthly', 'post office', 'bank', 'saving', 'jama', 'har mahine jama', 'rd ka hisaab', 'bachat' ],
  defaultPinned: false,
  isNew: false,
  tileBg: '#efe9fa',
  tileFg: '#7c3aed',
  iconSVG: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="13" cy="13" r="9"/><path d="M13 8v5l3.5 2"/><path d="M20 5.5v3h-3"/></svg>`,
  presets: [
    { label: '₹2k · 3Y', values: { monthly: 2000, rate: 6.7, years: 3 } },
    { label: '₹5k · 5Y', values: { monthly: 5000, rate: 7, years: 5 } },
    { label: '₹10k · 5Y', values: { monthly: 10000, rate: 7.2, years: 5 } }
  ],
  fields: [
    { key: 'monthly', label: 'Monthly Deposit (₹)', min: 500, max: 200000, step: 500, default: 5000 },
    { key: 'rate', label: 'Interest Rate (% p.a.)', min: 1, max: 15, step: 0.1, default: 7 },
    { key: 'years', label: 'Tenure (Years)', min: 1, max: 15, step: 1, default: 5 }
  ],
  calc(v) {
    const monthly = Math.max(0, Number(v.monthly) || 0);
    const rate = Math.max(0, Number(v.rate) || 0);
    const years = Math.max(1, Number(v.years) || 1);

    const months = years * 12;
    const invested = monthly * months;
    const qRate = rate / 100 / 4;

    let maturity = 0;
    for (let m = 0; m < months; m++) {
      const remQuarters = (months - m) / 3;
      maturity += monthly * Math.pow(1 + qRate, remQuarters);
    }
    const interest = Math.max(0, maturity - invested);

    const f = window.FHFormat;
    return {
      heroLabel: 'RD Maturity Value',
      heroValue: f.money(maturity),
      metrics: [
        { label: 'Total Deposited', value: f.money(invested) },
        { label: 'Interest Earned', value: f.money(interest) }
      ],
      chartHTML: window.FHCharts.donutSVG([
        { label: 'Deposited', value: invested, color: '#7c3aed' },
        { label: 'Interest', value: interest, color: '#10b981' }
      ]),
      copyText: [
        `HISU — RD Calculator`,
        `Monthly Deposit: ${f.money(monthly)} | Rate: ${rate}% | Tenure: ${years} yrs`,
        `Total Deposited: ${f.money(invested)}`,
        `Interest Earned: ${f.money(interest)}`,
        `Maturity Value: ${f.money(maturity)}`
      ].join('\n')
    };
  }
});