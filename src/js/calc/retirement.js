/* js/calc/retirement.js */
window.FHRegisterTool({
  id: 'retirement',
  rank: 3,
  name: 'Retirement / FIRE Calculator',
  shortLabel: 'Retirement',
  planner: true,
  profileMap: { monthlyExpense: 'expense' },
  category: 'Planning',
  tag: 'FIRE Corpus',
  subtitle: 'Retirement corpus aur FIRE number',
  keywords: ['retirement', 'fire', 'corpus', 'financial freedom', 'pension plan', 'retirement kab', 'azadi ka paisa'],
  defaultPinned: false,
  isNew: true,
  ratesNeeded: false,
  tileBg: '#efe9fa',
  tileFg: '#7c3aed',
  iconSVG: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 18h18"/><path d="M7 18a6 6 0 0 1 12 0"/><path d="M13 5v4"/><path d="M6.5 9.5l2.5 2"/><path d="M19.5 9.5l-2.5 2"/></svg>`,
  presets: [
    { label: 'Age 29→60 · ₹50k/m', values: { currentAge: 29, retireAge: 60, lifeAge: 85, monthlyExpense: 50000, inflation: 6, postRate: 9 } },
    { label: 'Age 32→55 · ₹60k/m', values: { currentAge: 32, retireAge: 55, lifeAge: 85, monthlyExpense: 60000, inflation: 6, postRate: 9 } },
    { label: 'FIRE 45 · ₹75k/m', values: { currentAge: 30, retireAge: 45, lifeAge: 85, monthlyExpense: 75000, inflation: 6, postRate: 9 } }
  ],
  fields: [
    { key: 'currentAge', label: 'Current Age', min: 18, max: 70, step: 1, default: 29 },
    { key: 'retireAge', label: 'Retirement Age', min: 35, max: 75, step: 1, default: 60 },
    { key: 'monthlyExpense', label: 'Today Monthly Expense (₹)', min: 10000, max: 1000000, step: 5000, default: 50000 },
    { key: 'inflation', label: 'Inflation (% p.a.)', min: 2, max: 15, step: 0.5, default: 6 },
    { key: 'postRate', label: 'Post-Retirement Return (%)', min: 4, max: 15, step: 0.5, default: 9 },
    { key: 'lifeAge', label: 'Life Expectancy (Age)', min: 60, max: 100, step: 1, default: 85 },
    { key: 'existingCorpus', label: 'Current Existing Corpus (₹)', min: 0, max: 100000000, step: 100000, default: 0 }
  ],
  calc(v) {
    const currentAge = Math.max(18, Number(v.currentAge) || 29);
    const retireAge = Math.max(currentAge + 1, Number(v.retireAge) || 60);
    const lifeAge = Math.max(retireAge + 5, Number(v.lifeAge) || 85);
    const monthlyExpense = Math.max(0, Number(v.monthlyExpense) || 0);
    const inflation = Math.max(0, Number(v.inflation) || 6);
    const postRate = Math.max(0, Number(v.postRate) || 9);

    const yearsToRetire = retireAge - currentAge;
    const retireYears = lifeAge - retireAge;
    const annualExpenseAtRetire = monthlyExpense * 12 * Math.pow(1 + inflation / 100, yearsToRetire);

    const realRate = ((1 + postRate / 100) / (1 + inflation / 100)) - 1;
    const corpus = Math.abs(realRate) < 1e-6
      ? annualExpenseAtRetire * retireYears
      : annualExpenseAtRetire * ((1 - Math.pow(1 + realRate, -retireYears)) / realRate) * (1 + realRate);

    const existingCorpus = Math.max(0, Number(v.existingCorpus) || 0);
    const grownExisting = existingCorpus * Math.pow(1 + postRate / 100, yearsToRetire);
    const gap = Math.max(0, corpus - grownExisting);

    const f = window.FHFormat;
    return {
      heroLabel: `Target Corpus at Age ${retireAge}`,
      heroValue: f.money(corpus),
      metrics: [
        { label: 'Gap after existing corpus', value: f.money(gap) },
        { label: `Annual Expense @ ${retireAge}`, value: f.money(annualExpenseAtRetire) },
        { label: 'Years to Build', value: `${yearsToRetire} years` }
      ],
      chartHTML: window.FHCharts.donutSVG([
        { label: 'Inflated Need', value: annualExpenseAtRetire * retireYears, color: '#7c3aed' },
        { label: 'Corpus Target', value: Math.max(1, corpus), color: '#10b981' }
      ]),
      copyText: [
        `HISU — Retirement / FIRE Calculator`,
        `Current Age: ${currentAge} | Retire Age: ${retireAge} (${yearsToRetire} yrs left)`,
        `Annual Expense at Retirement: ${f.money(annualExpenseAtRetire)}`,
        `Target Corpus: ${f.money(corpus)}`
      ].join('\n')
    };
  }
});