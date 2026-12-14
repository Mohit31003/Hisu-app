/* js/calc/inflation.js */
window.FHRegisterTool({
  id: 'inflation',
  rank: 4,
  name: 'Inflation Calculator',
  shortLabel: 'Inflation',
  category: 'Planning',
  tag: 'Inflation',
  subtitle: 'Future value of today’s money',
  keywords: ['inflation', 'future value', 'purchasing power', 'mehngai', 'aaj ka paisa kal'],
  defaultPinned: false,
  isNew: false,
  ratesNeeded: false,
  tileBg: '#fbe7ec',
  tileFg: '#e11d48',
  iconSVG: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19l6-6 4 3 6-7"/><path d="M16.5 9H21v4.5"/><path d="M5 22h16"/></svg>`,
  presets: [
    { label: '₹1L · 6% · 10Y', values: { amount: 100000, rate: 6, years: 10 } },
    { label: '₹5L · 6% · 15Y', values: { amount: 500000, rate: 6, years: 15 } },
    { label: '₹10L · 7% · 20Y', values: { amount: 1000000, rate: 7, years: 20 } }
  ],
  fields: [
    { key: 'amount', label: 'Today Cost / Amount (₹)', min: 100, max: 100000000, step: 5000, default: 100000 },
    { key: 'rate', label: 'Inflation Rate (% p.a.)', min: 1, max: 25, step: 0.5, default: 6 },
    { key: 'years', label: 'Years Ahead', min: 1, max: 50, step: 1, default: 10 }
  ],
  calc(v) {
    const amount = Math.max(0, Number(v.amount) || 0);
    const rate = Math.max(0, Number(v.rate) || 0);
    const years = Math.max(1, Number(v.years) || 1);

    const futureCost = amount * Math.pow(1 + rate / 100, years);
    const extraCost = Math.max(0, futureCost - amount);

    const f = window.FHFormat;
    return {
      heroLabel: `Future Cost (${years} Yrs)`,
      heroValue: f.money(futureCost),
      metrics: [
        { label: 'Today Value', value: f.money(amount) },
        { label: 'Inflation Increase', value: f.money(extraCost) }
      ],
      chartHTML: window.FHCharts.donutSVG([
        { label: 'Today Cost', value: amount, color: '#3b82f6' },
        { label: 'Inflation Add', value: extraCost, color: '#e11d48' }
      ]),
      copyText: [
        `HISU — Inflation Calculator`,
        `Today Amount: ${f.money(amount)} | Inflation: ${rate}% | Period: ${years} yrs`,
        `Future Equivalent Cost: ${f.money(futureCost)} (+${f.money(extraCost)})`
      ].join('\n')
    };
  }
});