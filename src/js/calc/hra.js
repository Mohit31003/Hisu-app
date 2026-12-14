/* js/calc/hra.js */
window.FHRegisterTool({
  id: 'hra',
  rank: 3,
  name: 'HRA Exemption Calculator',
  shortLabel: 'HRA',
  category: 'Tax',
  tag: 'Rent Rule',
  subtitle: 'HRA exemption — lowest of the three rules',
  keywords: ['hra', 'house rent allowance', 'exemption', 'rent', 'kiraya', 'hra chhoot', 'ghar ka kiraya'],
  defaultPinned: false,
  isNew: true,
  ratesNeeded: false,
  tileBg: '#fbe7ec',
  tileFg: '#e11d48',
  iconSVG: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11.5 13 4l9 7.5"/><path d="M6.5 10V21h13V10"/></svg>`,
  modes: [
    { value: 'metro', label: 'Metro (50% Basic)' },
    { value: 'non-metro', label: 'Non-Metro (40% Basic)' }
  ],
  presets: [
    { label: '₹50k Basic · ₹25k Rent', values: { basic: 50000, hraRec: 20000, rent: 25000 } },
    { label: '₹70k Basic · ₹30k Rent', values: { basic: 70000, hraRec: 28000, rent: 30000 } },
    { label: '₹1L Basic · ₹45k Rent', values: { basic: 100000, hraRec: 40000, rent: 45000 } }
  ],
  fields: [
    { key: 'basic', label: 'Monthly Basic Salary (₹)', min: 5000, max: 1000000, step: 2000, default: 50000 },
    { key: 'hraRec', label: 'Monthly HRA Received (₹)', min: 0, max: 1000000, step: 1000, default: 20000 },
    { key: 'rent', label: 'Monthly Rent Paid (₹)', min: 0, max: 1000000, step: 1000, default: 25000 }
  ],
  calc(v) {
    const basic = Math.max(0, Number(v.basic) || 0);
    const hraRec = Math.max(0, Number(v.hraRec) || 0);
    const rent = Math.max(0, Number(v.rent) || 0);
    const cityFactor = v.mode === 'non-metro' ? 0.4 : 0.5;

    const r1 = hraRec;
    const r2 = Math.max(0, rent - 0.1 * basic);
    const r3 = cityFactor * basic;
    const exemptMonthly = Math.max(0, Math.min(r1, r2, r3));
    const taxableMonthly = Math.max(0, hraRec - exemptMonthly);

    const f = window.FHFormat;
    return {
      heroLabel: 'Monthly Tax-Exempt HRA',
      heroValue: f.money(exemptMonthly),
      metrics: [
        { label: 'Annual Exemption', value: f.money(exemptMonthly * 12) },
        { label: 'Taxable HRA / mo', value: f.money(taxableMonthly) }
      ],
      chartHTML: window.FHCharts.donutSVG([
        { label: 'Exempt HRA', value: exemptMonthly, color: '#10b981' },
        { label: 'Taxable HRA', value: taxableMonthly, color: '#e11d48' }
      ]),
      copyText: [
        `HISU — HRA Exemption (${v.mode === 'non-metro' ? 'Non-Metro' : 'Metro'})`,
        `Exempt HRA: ${f.money(exemptMonthly)}/mo (${f.money(exemptMonthly * 12)}/yr)`,
        `Taxable HRA: ${f.money(taxableMonthly)}/mo`
      ].join('\n')
    };
  }
});