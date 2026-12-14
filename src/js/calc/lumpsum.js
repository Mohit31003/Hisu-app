/* js/calc/lumpsum.js */
window.FHRegisterTool({
  id: 'lumpsum',
  rank: 3,
  name: 'Lumpsum Calculator',
  shortLabel: 'Lumpsum',
  category: 'Investment',
  tag: 'One-time',
  subtitle: 'One-time investment future value',
  keywords: ['lumpsum', 'one time investment', 'future value', 'mutual fund', 'ek baar nivesh', 'lump sum'],
  defaultPinned: false,
  isNew: true,
  ratesNeeded: false,
  tileBg: '#e8effa',
  tileFg: '#2563eb',
  iconSVG: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="13" cy="13" r="9"/><path d="M13 8v10"/><path d="M9.5 11.5h7"/><path d="M9.5 14.5h7"/></svg>`,
  presets: [
    { label: '₹1L · 10Y', values: { principal: 100000, rate: 12, years: 10 } },
    { label: '₹5L · 10Y', values: { principal: 500000, rate: 12, years: 10 } },
    { label: '₹10L · 15Y', values: { principal: 1000000, rate: 13, years: 15 } }
  ],
  fields: [
    { key: 'principal', label: 'Investment Amount (₹)', min: 1000, max: 50000000, step: 5000, default: 100000 },
    { key: 'rate', label: 'Expected Return (% p.a.)', min: 1, max: 35, step: 0.5, default: 12 },
    { key: 'years', label: 'Time Period (Years)', min: 1, max: 40, step: 1, default: 10 }
  ],
  calc(v) {
    const principal = Math.max(0, Number(v.principal) || 0);
    const rate = Math.max(0, Number(v.rate) || 0);
    const years = Math.max(1, Number(v.years) || 1);

    const maturity = principal * Math.pow(1 + rate / 100, years);
    const returns = Math.max(0, maturity - principal);

    const f = window.FHFormat;
    return {
      heroLabel: 'Future Value',
      heroValue: f.money(maturity),
      metrics: [
        { label: 'Invested Amount', value: f.money(principal) },
        { label: 'Est. Returns', value: f.money(returns) }
      ],
      chartHTML: window.FHCharts.donutSVG([
        { label: 'Principal', value: principal, color: '#2563eb' },
        { label: 'Returns', value: returns, color: '#10b981' }
      ]),
      copyText: [
        `HISU — Lumpsum Calculator`,
        `Invested: ${f.money(principal)} | Return: ${rate}% | Tenure: ${years} yrs`,
        `Est. Returns: ${f.money(returns)}`,
        `Future Value: ${f.money(maturity)}`
      ].join('\n')
    };
  }
});