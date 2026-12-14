/* js/calc/gratuity.js */
window.FHRegisterTool({
  id: 'gratuity',
  rank: 2,
  name: 'Gratuity Calculator',
  shortLabel: 'Gratuity',
  category: 'Salary',
  tag: 'Service',
  subtitle: 'Estimated gratuity payout on job exit',
  keywords: ['gratuity', 'job change', 'service years', 'naukri chhodi', 'gratuity ka paisa'],
  defaultPinned: false,
  isNew: true,
  ratesNeeded: false,
  tileBg: '#faeee0',
  tileFg: '#b45309',
  iconSVG: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 4v18"/><path d="M17.5 7.5H10.5a3 3 0 0 0 0 6h5a3 3 0 0 1 0 6H8.5"/></svg>`,
  presets: [
    { label: '₹30k · 5Y', values: { salary: 30000, years: 5 } },
    { label: '₹50k · 8Y', values: { salary: 50000, years: 8 } },
    { label: '₹80k · 12Y', values: { salary: 80000, years: 12 } }
  ],
  fields: [
    { key: 'salary', label: 'Last Drawn Basic + DA (₹/mo)', min: 5000, max: 1000000, step: 2000, default: 40000 },
    { key: 'years', label: 'Years of Service', min: 1, max: 45, step: 1, default: 8 },
    { key: 'covered', label: 'Covered under Gratuity Act', type: 'toggle', default: true, hint: 'Covered: 15/26 formula · Not covered: 15/30' }
  ],
  calc(v) {
    const salary = Math.max(0, Number(v.salary) || 0);
    const years = Math.max(0, Number(v.years) || 0);

    const eligible = years >= 5;
    const covered = v.covered !== false;
    const denom = covered ? 26 : 30;
    const rawGratuity = (15 / denom) * salary * years;
    const taxFreeCap = 2000000;
    const taxFreePortion = Math.min(rawGratuity, taxFreeCap);

    const f = window.FHFormat;
    return {
      heroLabel: eligible ? 'Estimated Gratuity' : 'Estimated Gratuity (5+ yrs rule)',
      heroValue: f.money(rawGratuity),
      metrics: [
        { label: 'Eligibility (5+ Yrs)', value: eligible ? 'Eligible' : 'Below 5 Years' },
        { label: 'Formula used', value: covered ? '15/26 × salary × years' : '15/30 × salary × years' },
        { label: 'Tax-Exempt Cap Note', value: `Up to ${f.money(taxFreeCap)}` }
      ],
      chartHTML: window.FHCharts.donutSVG([
        { label: 'Tax-Free Cap', value: taxFreePortion, color: '#10b981' },
        { label: 'Above Cap', value: Math.max(0, rawGratuity - taxFreeCap), color: '#f59e0b' }
      ]),
      copyText: [
        `HISU — Gratuity Calculator`,
        `Last Drawn (Basic+DA): ${f.money(salary)} | Service: ${years} yrs`,
        `Estimated Gratuity: ${f.money(rawGratuity)}`,
        `Formula: ${covered ? 'Act covered (15/26)' : 'Not covered (15/30)'}`,
        `Status: ${eligible ? 'Eligible (5+ years)' : 'Usually requires 5+ years continuous service'}`
      ].join('\n')
    };
  }
});