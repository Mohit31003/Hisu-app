/* js/calc/nsc.js */
window.FHRegisterTool({
  id: 'nsc',
  rank: 6,
  name: 'NSC Calculator',
  shortLabel: 'NSC',
  category: 'Savings',
  tag: '5-Yr Post',
  subtitle: 'National Savings Certificate maturity',
  keywords: ['nsc', 'national savings certificate', 'post office', 'post office yojana', 'nsc ka byaj'],
  defaultPinned: false,
  isNew: true,
  ratesNeeded: true,
  ratePath: 'savings.nsc.rate',
  tileBg: '#e8effa',
  tileFg: '#2563eb',
  iconSVG: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4h11l3 3v15H6V4z"/><path d="M9.5 11h7"/><path d="M9.5 15h5"/></svg>`,
  presets: [
    { label: '₹50k · 5Y', values: { deposit: 50000, rate: 7.7, years: 5 } },
    { label: '₹1L · 5Y', values: { deposit: 100000, rate: 7.7, years: 5 } },
    { label: '₹2L · 5Y', values: { deposit: 200000, rate: 7.7, years: 5 } }
  ],
  fields: [
    { key: 'deposit', label: 'Investment Amount (₹)', min: 1000, max: 10000000, step: 1000, default: 100000 },
    { key: 'rate', label: 'NSC Rate (%)', locked: true, source: 'savings.nsc.rate', default: 7.7 },
  ],
  calc(v) {
    const deposit = Math.max(0, Number(v.deposit) || 0);
    const rate = Number(v.rate) > 0
      ? Number(v.rate)
      : window.FHRates.get('savings.nsc.rate', 7.7);
    const years = 5;   // NSC is a fixed 5-year instrument

    const maturity = deposit * Math.pow(1 + rate / 100, years);
    const interest = Math.max(0, maturity - deposit);

    const f = window.FHFormat;
    return {
      heroLabel: 'NSC Maturity Value',
      heroValue: f.money(maturity),
      metrics: [
        { label: 'Principal Invested', value: f.money(deposit) },
        { label: 'Interest Earned', value: f.money(interest) }
      ],
      chartHTML: window.FHCharts.donutSVG([
        { label: 'Principal', value: deposit, color: '#2563eb' },
        { label: 'Interest', value: interest, color: '#10b981' }
      ]),
      copyText: [
        `HISU — NSC Calculator`,
        `Deposit: ${f.money(deposit)} | Rate: ${rate}% | Tenure: 5 years (fixed)`,
        `Interest Earned: ${f.money(interest)}`,
        `Maturity Value: ${f.money(maturity)}`,
        `Rate source: ${window.FHRates.get('savings.nsc.rate', 7.7)}% (updated ${window.FHRates.updatedOn()})`
      ].join('\n')
    };
  }
});