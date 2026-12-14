/* js/calc/tax-saver-fd.js */
window.FHRegisterTool({
  id: 'tax-saver-fd',
  name: 'Tax Saver FD Calculator',
  shortLabel: 'Tax Saver FD',
  category: 'Savings',
  rank: 9,
  tag: '5 years',
  subtitle: '5-year FD with 80C tax saving',
  keywords: ['tax saver fd', '5 year fd', '80c fd', 'tax saving fd', 'fixed deposit tax'],
  isNew: true,
  tileBg: '#e6f4f1',
  tileFg: '#0f766e',
  iconSVG: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="20" height="16" rx="2"/><path d="M8 5v16"/><path d="M13 9h6"/><path d="M13 13h6"/></svg>`,
  presets: [
    { label: '₹1.5L · 7% · 30%', values: { deposit: 150000, rate: 7, slab: 30 } },
    { label: '₹1L · 7.5% · 20%', values: { deposit: 100000, rate: 7.5, slab: 20 } },
    { label: '₹1.5L · 6.5% · 30%', values: { deposit: 150000, rate: 6.5, slab: 30 } }
  ],
  fields: [
    { key: 'deposit', label: 'Deposit Amount (₹)', min: 1000, max: 150000, step: 5000, default: 150000 },
    { key: 'rate', label: 'Interest Rate (% p.a.)', min: 4, max: 10, step: 0.05, default: 7 },
    { key: 'slab', label: 'Your Tax Slab (%)', min: 5, max: 30, step: 5, default: 30 }
  ],
  calc(v) {
    const f = window.FHFormat;
    const deposit = Math.max(0, Number(v.deposit) || 0);
    const rate = Math.max(0, Number(v.rate) || 0);
    const slab = Math.max(0, Number(v.slab) || 0);

    const maturity = deposit * Math.pow(1 + rate / 400, 20);        // quarterly, 5 years
    const interest = Math.max(0, maturity - deposit);
    const taxSaved = Math.min(deposit, 150000) * slab / 100 * 1.04;  // with cess
    const effective = deposit > 0 ? ((interest + taxSaved) / deposit) * 100 : 0;

    return {
      heroLabel: 'Maturity Amount (5 years)',
      heroValue: f.money(maturity),
      metrics: [
        { label: 'Interest earned', value: f.money(interest) },
        { label: 'Tax saved under 80C', value: f.money(taxSaved) },
        { label: 'Total benefit', value: f.money(interest + taxSaved) },
        { label: 'Effective return', value: `${effective.toFixed(1)}% over 5 yrs` }
      ],
      chartHTML: window.FHCharts.donutSVG([
        { label: 'Deposit', value: deposit, color: '#0f766e' },
        { label: 'Interest', value: interest, color: '#10b981' }
      ]),
      copyText: [
        'HISU — Tax Saver FD',
        `Deposit: ${f.money(deposit)} | Rate: ${rate}% | Slab: ${slab}%`,
        `Maturity: ${f.money(maturity)}`,
        `Interest: ${f.money(interest)}`,
        `Tax saved (80C): ${f.money(taxSaved)}`,
        'TDS may apply on interest earned'
      ].join('\n')
    };
  }
});
