/* js/calc/emergency-fund.js */
window.FHRegisterTool({
  id: 'emergency-fund',
  rank: 2,
  name: 'Emergency Fund Calculator',
  shortLabel: 'Emergency',
  planner: true,
  profileMap: { monthlyExpense: 'expense' },
  category: 'Planning',
  tag: 'Safety Net',
  subtitle: 'How much cash cover you need',
  keywords: ['emergency fund', '6 month', 'safety net', 'cash buffer', 'aapati ka paisa', '6 mahine ka kharcha'],
  defaultPinned: false,
  isNew: true,
  ratesNeeded: false,
  tileBg: '#faeee0',
  tileFg: '#b45309',
  iconSVG: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 4l7 3.2v5.3c0 5-3 9.2-7 10.5-4-1.3-7-5.5-7-10.5V7.2L13 4z"/><path d="M13 10v6"/><path d="M10 13h6"/></svg>`,
  presets: [
    { label: '₹25k/m · 6M', values: { monthlyExpense: 25000, months: 6 } },
    { label: '₹40k/m · 6M', values: { monthlyExpense: 40000, months: 6 } },
    { label: '₹75k/m · 9M', values: { monthlyExpense: 75000, months: 9 } }
  ],
  fields: [
    { key: 'monthlyExpense', label: 'Essential Monthly Expense (₹)', min: 2000, max: 1000000, step: 2000, default: 40000 },
    { key: 'months', label: 'Months of Cover', min: 3, max: 24, step: 1, default: 6 }
  ],
  calc(v) {
    const monthlyExpense = Math.max(0, Number(v.monthlyExpense) || 0);
    const months = Math.max(1, Number(v.months) || 6);

    const fundNeeded = monthlyExpense * months;
    const annualExpense = monthlyExpense * 12;

    const f = window.FHFormat;
    return {
      heroLabel: `Emergency Fund (${months} Months)`,
      heroValue: f.money(fundNeeded),
      metrics: [
        { label: 'Monthly Essentials', value: f.money(monthlyExpense) },
        { label: '12-Month Benchmark', value: f.money(annualExpense) }
      ],
      chartHTML: window.FHCharts.donutSVG([
        { label: `${months}M Buffer`, value: fundNeeded, color: '#f59e0b' },
        { label: `Rest of Year`, value: Math.max(0, annualExpense - fundNeeded), color: '#e5e7eb' }
      ]),
      copyText: [
        `HISU — Emergency Fund Calculator`,
        `Essential Monthly Expense: ${f.money(monthlyExpense)} | Cover: ${months} months`,
        `Recommended Emergency Fund: ${f.money(fundNeeded)}`
      ].join('\n')
    };
  }
});