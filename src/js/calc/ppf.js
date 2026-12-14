/* js/calc/ppf.js */
window.FHRegisterTool({
  id: 'ppf',
  rank: 3,
  name: 'PPF Calculator',
  shortLabel: 'PPF',
  category: 'Savings',
  tag: 'EEE Tax-Free',
  subtitle: '15-year PPF maturity & yearly interest',
  keywords: ['ppf', 'public provident fund', '15 year', 'tax free', 'saving', 'ppf ka hisaab', '15 saal', 'bachat yojana'],
  defaultPinned: false,
  isNew: true,
  ratesNeeded: true,
  ratePath: 'savings.ppf.rate',
  tileBg: '#e6f4f1',
  tileFg: '#0f766e',
  iconSVG: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 4 4 9h18L13 4z"/><path d="M7 9v10"/><path d="M13 9v10"/><path d="M19 9v10"/><path d="M3.5 22h19"/></svg>`,
  presets: [
    { label: '₹50k/yr · 15Y', values: { yearly: 50000, rate: 7.1, years: 15 } },
    { label: '₹1L/yr · 15Y', values: { yearly: 100000, rate: 7.1, years: 15 } },
    { label: '₹1.5L/yr · 15Y', values: { yearly: 150000, rate: 7.1, years: 15 } }
  ],
  fields: [
    { key: 'yearly', label: 'Yearly Deposit (₹)', min: 500, max: 150000, step: 500, default: 100000 },
    { key: 'rate', label: 'PPF Rate (%)', locked: true, source: 'savings.ppf.rate', default: 7.1 },
    { key: 'years', label: 'Tenure (Years)', min: 15, max: 50, step: 5, default: 15 }
  ],
  calc(v) {
    const yearly = Math.max(0, Number(v.yearly) || 0);
    const rate = Number(v.rate) > 0
      ? Number(v.rate)
      : window.FHRates.get('savings.ppf.rate', 7.1);
    const years = Math.max(1, Number(v.years) || 15);

    let balance = 0;
    for (let y = 0; y < years; y++) {
      balance = (balance + yearly) * (1 + rate / 100);
    }
    const invested = yearly * years;
    const interest = Math.max(0, balance - invested);

    const f = window.FHFormat;
    return {
      heroLabel: 'PPF Maturity Corpus',
      heroValue: f.money(balance),
      metrics: [
        { label: 'Total Invested', value: f.money(invested) },
        { label: 'Interest Earned', value: f.money(interest) }
      ],
      chartHTML: window.FHCharts.donutSVG([
        { label: 'Invested', value: invested, color: '#0f766e' },
        { label: 'Interest', value: interest, color: '#10b981' }
      ]),
      copyText: [
        `HISU — PPF Calculator`,
        `Yearly Deposit: ${f.money(yearly)} | Rate: ${rate}% | Tenure: ${years} yrs`,
        `Total Invested: ${f.money(invested)}`,
        `Interest Earned: ${f.money(interest)}`,
        `Maturity Corpus: ${f.money(balance)}`,
        `Rate source: ${window.FHRates.get('savings.ppf.rate', 7.1)}% (updated ${window.FHRates.updatedOn()})`
      ].join('\n')
    };
  }
});