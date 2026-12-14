/* js/calc/ctc-inhand.js */
window.FHRegisterTool({
  id: 'ctc-inhand',
  name: 'CTC to In-Hand Salary Calculator',
  shortLabel: 'CTC → In-Hand',
  category: 'Salary',
  rank: 3,
  tag: 'Salary',
  subtitle: 'Take-home salary from your annual CTC',
  keywords: ['ctc', 'in hand salary', 'take home', 'salary calculator', 'ctc to inhand', 'hath me kitna', 'net salary'],
  isNew: true,
  tileBg: '#e8effa',
  tileFg: '#2563eb',
  iconSVG: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="20" height="13" rx="2"/><circle cx="13" cy="13.5" r="3"/><path d="M7 11v5"/><path d="M19 11v5"/></svg>`,
  presets: [
    { label: '₹6L CTC', values: { ctc: 600000, basicPct: 40, hraPct: 50 } },
    { label: '₹12L CTC', values: { ctc: 1200000, basicPct: 40, hraPct: 50 } },
    { label: '₹24L CTC', values: { ctc: 2400000, basicPct: 45, hraPct: 50 } }
  ],
  fields: [
    { key: 'ctc', label: 'Annual CTC (₹)', min: 200000, max: 10000000, step: 50000, default: 1200000 },
    { key: 'basicPct', label: 'Basic — % of CTC', min: 30, max: 60, step: 1, default: 40 },
    { key: 'hraPct', label: 'HRA — % of Basic', min: 40, max: 60, step: 5, default: 50 },
    { key: 'variablePct', label: 'Variable Pay (% of CTC)', min: 0, max: 40, step: 1, default: 0, advanced: true, hint: 'Bonus or incentive not paid every month' },
    { key: 'employerNps', label: 'Employer NPS (14% of basic)', type: 'toggle', default: false, advanced: true }
  ],
  calc(v) {
    const f = window.FHFormat;
    const ctc = Math.max(0, Number(v.ctc) || 0);
    const basicPct = Math.max(0, Number(v.basicPct) || 0);
    const hraPct = Math.max(0, Number(v.hraPct) || 0);

    const variablePct = Math.max(0, Math.min(40, Number(v.variablePct) || 0));
    const fixedCtc = ctc * (1 - variablePct / 100);

    const basic = fixedCtc * basicPct / 100;
    const hra = basic * hraPct / 100;
    const employerPf = basic * 0.12;
    const gratuity = basic * 0.0481;
    const employeePf = basic * 0.12;
    const employerNpsAmt = v.employerNps ? basic * 0.14 : 0;
    const profTax = 2400;
    const special = Math.max(0, fixedCtc - basic - hra - employerPf - gratuity - employerNpsAmt);
    const gross = fixedCtc - employerPf - gratuity - employerNpsAmt;
    const annualNet = Math.max(0, gross - employeePf - profTax);

    return {
      heroLabel: 'Monthly In-Hand (before income tax)',
      heroValue: f.money(annualNet / 12),
      metrics: [
        { label: 'Annual take-home', value: f.money(annualNet) },
        { label: 'Basic (yearly)', value: f.money(basic) },
        { label: 'Employer PF + Gratuity', value: f.money(employerPf + gratuity) },
        { label: 'Special allowance', value: f.money(special) },
        { label: 'Variable pay (yearly)', value: f.money(ctc * variablePct / 100) }
      ],
      chartHTML: window.FHCharts.donutSVG([
        { label: 'Take-home', value: annualNet, color: '#10b981' },
        { label: 'PF + Gratuity', value: employerPf + gratuity + employeePf, color: '#2563eb' },
        { label: 'Professional tax', value: profTax, color: '#6b7280' }
      ]),
      copyText: [
        'HISU — CTC to In-Hand',
        `CTC: ${f.money(ctc)} | Basic: ${basicPct}% | HRA: ${hraPct}% of basic`,
        `Monthly in-hand (approx): ${f.money(annualNet / 12)}`,
        `Annual take-home: ${f.money(annualNet)}`,
        `Variable pay: ${f.money(ctc * variablePct / 100)}${v.employerNps ? ' | Employer NPS: ' + f.money(employerNpsAmt) : ''}`,
        'Note: income tax is deducted separately'
      ].join('\n')
    };
  }
});
