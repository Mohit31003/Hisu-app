/* js/calc/eps-pension.js */
window.FHRegisterTool({
  id: 'eps-pension',
  name: 'EPS Pension Calculator',
  shortLabel: 'EPS Pension',
  category: 'Retirement',
  rank: 2,
  tag: 'Pension',
  subtitle: 'Monthly pension under EPS',
  keywords: ['eps', 'pension', 'eps 95', 'monthly pension', 'retirement pension', 'pf pension'],
  isNew: true,
  tileBg: '#fbe7ec',
  tileFg: '#e11d48',
  iconSVG: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="13" cy="9" r="5"/><path d="M4 22c0-4.5 4-7 9-7s9 2.5 9 7"/></svg>`,
  presets: [
    { label: '₹15k · 20 years', values: { salary: 15000, years: 20 } },
    { label: '₹15k · 30 years', values: { salary: 15000, years: 30 } },
    { label: '₹10k · 10 years', values: { salary: 10000, years: 10 } }
  ],
  fields: [
    { key: 'salary', label: 'Average Pensionable Salary (₹)', min: 5000, max: 15000, step: 500, default: 15000 },
    { key: 'years', label: 'Pensionable Service (Years)', min: 1, max: 40, step: 1, default: 20 },
    { key: 'pastService', label: 'Past Service before EPS (Years)', min: 0, max: 20, step: 1, default: 0, advanced: true, hint: 'Service before 1995 — approximate' }
  ],
  calc(v) {
    const f = window.FHFormat;
    const salary = Math.max(0, Math.min(15000, Number(v.salary) || 0));
    const past = Math.max(0, Number(v.pastService) || 0);
    const years = Math.max(0, Math.min(35, (Number(v.years) || 0) + past));

    let pension = salary * years / 70;          // EPS-95 formula
    if (pension < 1000 && years >= 10) pension = 1000;
    if (pension > 7500) pension = 7500;

    return {
      heroLabel: 'Monthly EPS Pension',
      heroValue: f.money(pension),
      metrics: [
        { label: 'Yearly pension', value: f.money(pension * 12) },
        { label: 'Service counted', value: `${years} yrs (max 35)` },
        { label: 'Past service included', value: `${past} yrs` },
        { label: 'Salary cap used', value: f.money(salary) },
        { label: 'Formula', value: 'Salary × Years ÷ 70' }
      ],
      copyText: [
        'HISU — EPS Pension',
        `Pensionable salary: ${f.money(salary)} | Service: ${years} yrs`,
        `Monthly pension: ${f.money(pension)}`,
        'Minimum ₹1,000 (10+ years), maximum ₹7,500 per EPS-95'
      ].join('\n')
    };
  }
});
