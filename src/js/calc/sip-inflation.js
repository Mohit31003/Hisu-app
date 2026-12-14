/* js/calc/sip-inflation.js */
window.FHRegisterTool({
  id: 'sip-inflation',
  name: 'SIP with Inflation Calculator',
  shortLabel: 'SIP + Inflation',
  planner: true,
  category: 'Investment',
  rank: 6,
  tag: 'Real return',
  subtitle: 'SIP value in today’s money',
  keywords: ['inflation', 'real return', 'sip inflation', 'mehngai', 'purchasing power', 'aaj ke paise'],
  isNew: true,
  tileBg: '#e8f3ee',
  tileFg: '#10b981',
  iconSVG: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l6-7 4 4 8-9"/><path d="M18 8h4v4"/><path d="M4 23h18"/></svg>`,
  presets: [
    { label: '₹10k · 12% · 6% inf', values: { monthly: 10000, rate: 12, years: 10, inflation: 6 } },
    { label: '₹15k · 12% · 20Y', values: { monthly: 15000, rate: 12, years: 20, inflation: 6 } },
    { label: '₹5k · 10% · 5Y', values: { monthly: 5000, rate: 10, years: 5, inflation: 7 } }
  ],
  fields: [
    { key: 'monthly', label: 'Monthly SIP (₹)', min: 500, max: 500000, step: 500, default: 10000 },
    { key: 'rate', label: 'Expected Return (% p.a.)', min: 1, max: 35, step: 0.5, default: 12 },
    { key: 'years', label: 'Time Period (Years)', min: 1, max: 40, step: 1, default: 10 },
    { key: 'inflation', label: 'Inflation (% p.a.)', min: 0, max: 15, step: 0.5, default: 6 }
  ],
  calc(v) {
    const f = window.FHFormat;
    const monthly = Math.max(0, Number(v.monthly) || 0);
    const rate = Math.max(0, Number(v.rate) || 0);
    const years = Math.max(1, Number(v.years) || 1);
    const inflation = Math.max(0, Number(v.inflation) || 0);

    const i = rate / 1200;
    const n = years * 12;
    const invested = monthly * n;
    const nominal = i === 0 ? invested : monthly * (((Math.pow(1 + i, n) - 1) / i) * (1 + i));
    const real = nominal / Math.pow(1 + inflation / 100, years);
    const loss = Math.max(0, nominal - real);

    return {
      heroLabel: "Value in Today's Money",
      heroValue: f.money(real),
      metrics: [
        { label: 'Nominal maturity', value: f.money(nominal) },
        { label: 'Inflation eats away', value: f.money(loss) },
        { label: 'Total invested', value: f.money(invested) },
        { label: 'Real return (approx)', value: `${(rate - inflation).toFixed(1)}%` }
      ],
      chartHTML: window.FHCharts.donutSVG([
        { label: 'Real value', value: real, color: '#10b981' },
        { label: 'Inflation loss', value: loss, color: '#ef4444' }
      ]),
      copyText: [
        'HISU — SIP with Inflation',
        `SIP: ${f.money(monthly)}/month | Return: ${rate}% | Inflation: ${inflation}% | ${years} yrs`,
        `Nominal maturity: ${f.money(nominal)}`,
        `Value in today's money: ${f.money(real)}`,
        `Invested: ${f.money(invested)}`
      ].join('\n')
    };
  }
});
