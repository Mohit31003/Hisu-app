/* js/calc/scss.js */
window.FHRegisterTool({
  id: 'scss',
  rank: 5,
  name: 'SCSS Calculator',
  shortLabel: 'SCSS',
  category: 'Savings',
  tag: 'Senior',
  subtitle: 'Senior Citizen scheme quarterly payout',
  keywords: ['scss', 'senior citizen', 'quarterly interest', 'pensioner', 'buzurgon ki bachat', 'senior scheme'],
  defaultPinned: false,
  isNew: true,
  ratesNeeded: true,
  ratePath: 'savings.scss.rate',
  tileBg: '#e6f4f1',
  tileFg: '#0f766e',
  iconSVG: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="6" width="18" height="15" rx="2"/><path d="M4 11h18"/><path d="M9 16h4"/></svg>`,
  presets: [
    { label: '₹5L · 5Y', values: { deposit: 500000, rate: 8.2, years: 5 } },
    { label: '₹15L · 5Y', values: { deposit: 1500000, rate: 8.2, years: 5 } },
    { label: '₹30L · 5Y', values: { deposit: 3000000, rate: 8.2, years: 5 } }
  ],
  fields: [
    { key: 'deposit', label: 'Deposit Amount (₹)', min: 1000, max: 3000000, step: 10000, default: 1000000 },
    { key: 'rate', label: 'SCSS Rate (%)', locked: true, source: 'savings.scss.rate', default: 8.2 },
  ],
  calc(v) {
    const deposit = Math.max(0, Number(v.deposit) || 0);
    const rate = Number(v.rate) > 0
      ? Number(v.rate)
      : window.FHRates.get('savings.scss.rate', 8.2);
    const years = 5;   // SCSS is a fixed 5-year scheme

    const quarterlyInterest = (deposit * (rate / 100)) / 4;
    const totalInterest = quarterlyInterest * 4 * years;

    const f = window.FHFormat;
    return {
      heroLabel: 'Quarterly Interest Payout',
      heroValue: f.money(quarterlyInterest),
      metrics: [
        { label: 'Principal Deposit', value: f.money(deposit) },
        { label: `Total Interest (${years}Y)`, value: f.money(totalInterest) }
      ],
      chartHTML: window.FHCharts.donutSVG([
        { label: 'Principal', value: deposit, color: '#0f766e' },
        { label: 'Total Interest', value: totalInterest, color: '#10b981' }
      ]),
      copyText: [
        `HISU — SCSS Calculator`,
        `Deposit: ${f.money(deposit)} | Rate: ${rate}% | Tenure: ${years} yrs`,
        `Quarterly Payout: ${f.money(quarterlyInterest)}`,
        `Total Interest (${years} yrs): ${f.money(totalInterest)}`,
        `Rate source: ${window.FHRates.get('savings.scss.rate', 8.2)}% (updated ${window.FHRates.updatedOn()})`
      ].join('\n')
    };
  }
});