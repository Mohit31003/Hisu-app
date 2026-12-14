/* js/calc/cagr-xirr.js */
window.FHRegisterTool({
  id: 'cagr-xirr',
  rank: 5,
  name: 'CAGR / XIRR Calculator',
  shortLabel: 'CAGR',
  category: 'Investment',
  tag: 'Annual %',
  subtitle: 'Annualised growth rate of an investment',
  keywords: ['cagr', 'xirr', 'annual return', 'growth rate', 'asal munafa', 'saalana badhotri'],
  defaultPinned: false,
  isNew: true,
  ratesNeeded: false,
  tileBg: '#e8effa',
  tileFg: '#2563eb',
  iconSVG: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 20V14"/><path d="M10.3 20V11"/><path d="M15.7 20V8"/><path d="M21 20V5"/></svg>`,
  presets: [
    { label: '₹1L → ₹2.5L · 5Y', values: { initialValue: 100000, finalValue: 250000, years: 5 } },
    { label: '₹2L → ₹6L · 8Y', values: { initialValue: 200000, finalValue: 600000, years: 8 } },
    { label: '₹5L → ₹15L · 10Y', values: { initialValue: 500000, finalValue: 1500000, years: 10 } }
  ],
  fields: [
    { key: 'initialValue', label: 'Initial / Buy Value (₹)', min: 100, max: 100000000, step: 5000, default: 100000 },
    { key: 'finalValue', label: 'Final / Sell Value (₹)', min: 100, max: 500000000, step: 5000, default: 250000 },
    { key: 'years', label: 'Holding Period (Years)', min: 0.5, max: 40, step: 0.5, default: 5 }
  ],
  calc(v) {
    const initialValue = Math.max(1, Number(v.initialValue) || 1);
    const finalValue = Math.max(0, Number(v.finalValue) || 0);
    const years = Math.max(0.5, Number(v.years) || 1);

    const cagr = (Math.pow(finalValue / initialValue, 1 / years) - 1) * 100;
    const totalGain = finalValue - initialValue;

    const f = window.FHFormat;
    return {
      heroLabel: 'Annualized Growth (CAGR)',
      heroValue: `${cagr.toFixed(2)}%`,
      metrics: [
        { label: 'Absolute Gain / Loss', value: f.money(totalGain) },
        { label: 'Final Value', value: f.money(finalValue) }
      ],
      chartHTML: window.FHCharts.donutSVG([
        { label: 'Initial', value: initialValue, color: '#2563eb' },
        { label: 'Gain', value: Math.max(0, totalGain), color: '#10b981' }
      ]),
      copyText: [
        `HISU — CAGR Calculator`,
        `Initial: ${f.money(initialValue)} → Final: ${f.money(finalValue)} in ${years} yrs`,
        `CAGR: ${cagr.toFixed(2)}% | Net Gain: ${f.money(totalGain)}`
      ].join('\n')
    };
  }
});