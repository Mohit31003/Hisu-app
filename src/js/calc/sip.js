/* js/calc/sip.js */
window.FHRegisterTool({
  id: 'sip',
  name: 'SIP Calculator',
  shortLabel: 'SIP',
  tag: 'Monthly',
  rank: 1,
  category: 'Investment',
  subtitle: 'Systematic Investment Plan returns',
  keywords: ['sip', 'mutual fund', 'monthly', 'invest', 'return', 'compounding', 'wealth'],
  defaultPinned: true,
  isNew: false,
  tileBg: '#e8f3ee',
  tileFg: '#10b981',
  iconSVG: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 18l6.5-6.5 4.5 4.5L22 8"/><path d="M17.5 8H22v4.5"/><path d="M4 22h18"/></svg>`,
  presets: [
    { label: '₹5k · 10Y', values: { monthly: 5000, rate: 12, years: 10 } },
    { label: '₹10k · 15Y', values: { monthly: 10000, rate: 12, years: 15 } },
    { label: '₹25k · 20Y', values: { monthly: 25000, rate: 14, years: 20 } }
  ],
  fields: [
    { key: 'monthly', label: 'Monthly Investment (₹)', min: 500, max: 500000, step: 500, default: 10000 },
    { key: 'rate', label: 'Expected Return (% p.a.)', min: 1, max: 35, step: 0.5, default: 12 },
    { key: 'years', label: 'Time Period (Years)', min: 1, max: 40, step: 1, default: 10 }
  ],
  calc(v) {
    const monthly = Math.max(0, Number(v.monthly) || 0);
    const rate = Math.max(0, Number(v.rate) || 0);
    const years = Math.max(1, Number(v.years) || 1);

    const months = years * 12;
    const r = rate / 12 / 100;
    const invested = monthly * months;
    const maturity = r === 0
      ? invested
      : monthly * (((Math.pow(1 + r, months) - 1) / r) * (1 + r));
    const returns = Math.max(0, maturity - invested);

    const f = window.FHFormat;
    return {
      heroLabel: 'Estimated Maturity Value',
      heroValue: f.money(maturity),
      metrics: [
        { label: 'Total Invested', value: f.money(invested) },
        { label: 'Est. Returns', value: f.money(returns) }
      ],
      chartHTML: window.FHCharts.donutSVG([
        { label: 'Invested', value: invested, color: '#3b82f6' },
        { label: 'Returns', value: returns, color: '#10b981' }
      ]),
      copyText: [
        `HISU — SIP Calculator`,
        `Monthly SIP: ${f.money(monthly)} | Return: ${rate}% | Tenure: ${years} yrs`,
        `Total Invested: ${f.money(invested)}`,
        `Est. Returns: ${f.money(returns)}`,
        `Maturity Value: ${f.money(maturity)}`
      ].join('\n')
    };
  }
});