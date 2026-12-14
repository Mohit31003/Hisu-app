/* js/calc/kvp.js */
window.FHRegisterTool({
  id: 'kvp',
  rank: 7,
  name: 'KVP Calculator',
  shortLabel: 'KVP',
  category: 'Savings',
  tag: 'Doubling',
  subtitle: 'Kisan Vikas Patra — when your money doubles',
  keywords: ['kvp', 'kisan vikas patra', 'double', 'post office', 'paisa double kab', 'kvp'],
  defaultPinned: false,
  isNew: true,
  ratesNeeded: true,
  ratePath: 'savings.kvp.rate',
  tileBg: '#e8f3ee',
  tileFg: '#10b981',
  iconSVG: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 18l5.5-5.5 4 4L21 10"/><path d="M16.5 10H21v4.5"/></svg>`,
  presets: [
    { label: '₹50k · 7.5%', values: { deposit: 50000, rate: 7.5 } },
    { label: '₹1L · 7.5%', values: { deposit: 100000, rate: 7.5 } },
    { label: '₹5L · 7.5%', values: { deposit: 500000, rate: 7.5 } }
  ],
  fields: [
    { key: 'deposit', label: 'Deposit Amount (₹)', min: 1000, max: 10000000, step: 1000, default: 100000 },
    { key: 'rate', label: 'KVP Rate (%)', locked: true, source: 'savings.kvp.rate', default: 7.5 }
  ],
  calc(v) {
    const deposit = Math.max(0, Number(v.deposit) || 0);
    const rate = Number(v.rate) > 0
      ? Number(v.rate)
      : window.FHRates.get('savings.kvp.rate', 7.5);

    const yearsToDouble = Math.log(2) / Math.log(1 + rate / 100);
    const monthsToDouble = Math.round(yearsToDouble * 12);
    const doubledAmount = deposit * 2;

    const f = window.FHFormat;
    return {
      heroLabel: `Doubles in ~${yearsToDouble.toFixed(1)} Years`,
      heroValue: f.money(doubledAmount),
      metrics: [
        { label: 'Initial Deposit', value: f.money(deposit) },
        { label: 'Approx. Duration', value: `${monthsToDouble} months` }
      ],
      chartHTML: window.FHCharts.donutSVG([
        { label: 'Initial', value: deposit, color: '#10b981' },
        { label: 'Doubled Gain', value: deposit, color: '#3b82f6' }
      ]),
      copyText: [
        `HISU — KVP Calculator`,
        `Deposit: ${f.money(deposit)} | Rate: ${rate}%`,
        `Doubles in: ~${yearsToDouble.toFixed(2)} yrs (${monthsToDouble} months)`,
        `Maturity Amount: ${f.money(doubledAmount)}`,
        `Rate source: ${window.FHRates.get('savings.kvp.rate', 7.5)}% (updated ${window.FHRates.updatedOn()})`
      ].join('\n')
    };
  }
});