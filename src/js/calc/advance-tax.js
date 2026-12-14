/* js/calc/advance-tax.js */
window.FHRegisterTool({
  id: 'advance-tax',
  name: 'Advance Tax Schedule Calculator',
  shortLabel: 'Advance Tax',
  category: 'Tax',
  rank: 7,
  tag: 'Tax',
  subtitle: 'Advance tax installment dates and amounts',
  keywords: ['advance tax', 'tax installment', 'tax kab bharna', '15 june', 'self employed tax', 'quarterly tax'],
  isNew: true,
  tileBg: '#e8effa',
  tileFg: '#2563eb',
  iconSVG: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="20" height="17" rx="2"/><path d="M3 10h20"/><path d="M8 3v4"/><path d="M18 3v4"/><path d="M8 15h3"/><path d="M15 15h3"/></svg>`,
  presets: [
    { label: '₹50,000 tax', values: { tax: 50000 } },
    { label: '₹1,00,000 tax', values: { tax: 100000 } },
    { label: '₹2,50,000 tax', values: { tax: 250000 } }
  ],
  fields: [
    { key: 'tax', label: 'Estimated Annual Tax Liability (₹)', min: 10000, max: 5000000, step: 5000, default: 100000 },
    { key: 'tds', label: 'TDS already deducted (₹)', min: 0, max: 5000000, step: 5000, default: 0, hint: 'Salary TDS, bank TDS — jo already kat chuka hai' }
  ],
  calc(v) {
    const f = window.FHFormat;
    const grossTax = Math.max(0, Number(v.tax) || 0);
    const tds = Math.max(0, Number(v.tds) || 0);
    const tax = Math.max(0, grossTax - tds);
    const jun = tax * 0.15;
    const sep = tax * 0.45;
    const dec = tax * 0.75;
    const mar = tax;

    return {
      heroLabel: 'Advance tax still to pay',
      heroValue: f.money(jun),
      metrics: [
        { label: 'Gross tax', value: f.money(grossTax) },
        { label: 'TDS deducted', value: f.money(tds) },
        { label: 'By 15 Jun — 15%', value: f.money(jun) },
        { label: 'By 15 Sep — 45%', value: f.money(sep) },
        { label: 'By 15 Dec — 75%', value: f.money(dec) },
        { label: 'By 15 Mar — 100%', value: f.money(mar) }
      ],
      chartHTML: window.FHCharts.donutSVG([
        { label: 'Jun', value: jun, color: '#2563eb' },
        { label: 'Sep', value: sep - jun, color: '#3b82f6' },
        { label: 'Dec', value: dec - sep, color: '#60a5fa' },
        { label: 'Mar', value: mar - dec, color: '#93c5fd' }
      ]),
      copyText: [
        'HISU — Advance Tax Schedule',
        `Gross tax: ${f.money(grossTax)} | TDS: ${f.money(tds)}`,
        `Still to pay: ${f.money(tax)}`,
        `By 15 Jun: ${f.money(jun)} (15%)`,
        `By 15 Sep: ${f.money(sep)} (45%)`,
        `By 15 Dec: ${f.money(dec)} (75%)`,
        `By 15 Mar: ${f.money(mar)} (100%)`
      ].join('\n')
    };
  }
});
