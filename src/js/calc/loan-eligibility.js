/* js/calc/loan-eligibility.js */
window.FHRegisterTool({
  id: 'loan-eligibility',
  name: 'Loan Eligibility Calculator',
  shortLabel: 'Eligibility',
  category: 'Loan',
  profileMap: { income: 'income' },
  rank: 2,
  tag: 'Loan',
  subtitle: 'How much loan you can get on your salary',
  keywords: ['eligibility', 'loan eligibility', 'kitna loan milega', 'foir', 'income', 'salary based loan', 'home loan eligibility'],
  isNew: true,
  tileBg: '#faeee0',
  tileFg: '#b45309',
  iconSVG: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 21h18"/><path d="M7 21V13"/><path d="M13 21V7"/><path d="M19 21v-5"/><path d="M4 9l6-4 6 3 5-4"/></svg>`,
  presets: [
    { label: '₹60k salary · 20Y', values: { income: 60000, existingEmi: 0, rate: 9, years: 20 } },
    { label: '₹1L salary · 20Y', values: { income: 100000, existingEmi: 0, rate: 9, years: 20 } },
    { label: '₹1.5L · EMI ₹20k', values: { income: 150000, existingEmi: 20000, rate: 8.5, years: 25 } }
  ],
  fields: [
    { key: 'income', label: 'Monthly Net Income (₹)', min: 15000, max: 1000000, step: 5000, default: 60000 },
    { key: 'existingEmi', label: 'Existing EMIs (₹/month)', min: 0, max: 500000, step: 1000, default: 0 },
    { key: 'rate', label: 'Interest Rate (% p.a.)', min: 6, max: 20, step: 0.25, default: 9 },
    { key: 'years', label: 'Loan Tenure (Years)', min: 1, max: 30, step: 1, default: 20 },
    { key: 'coIncome', label: 'Co-applicant Monthly Income (₹)', min: 0, max: 1000000, step: 5000, default: 0 },
    { key: 'foir', label: 'FOIR — EMI to Income limit (%)', min: 30, max: 70, step: 5, default: 50, advanced: true, hint: 'Banks usually allow EMI up to 40-55% of income' }
  ],
  calc(v) {
    const f = window.FHFormat;
    const income = Math.max(0, Number(v.income) || 0);
    const existingEmi = Math.max(0, Number(v.existingEmi) || 0);
    const rate = Math.max(0, Number(v.rate) || 0);
    const years = Math.max(1, Number(v.years) || 1);

    const coIncome = Math.max(0, Number(v.coIncome) || 0);
    const foir = Math.min(70, Math.max(30, Number(v.foir) || 50));
    const totalIncome = income + coIncome;
    const maxEmi = totalIncome * foir / 100 - existingEmi;
    const r = rate / 1200;
    const n = years * 12;
    const eligible = maxEmi <= 0 ? 0 : (r === 0 ? maxEmi * n : maxEmi * ((Math.pow(1 + r, n) - 1) / (r * Math.pow(1 + r, n))));
    const totalPay = maxEmi <= 0 ? 0 : maxEmi * n;
    const interest = Math.max(0, totalPay - eligible);

    return {
      heroLabel: 'Eligible Loan Amount',
      heroValue: f.money(eligible),
      metrics: [
        { label: `Max EMI (${foir}% of ₹${Math.round(totalIncome / 1000)}k)`, value: f.money(Math.max(0, maxEmi)) },
        { label: 'Total Interest (full tenure)', value: f.money(interest) }
      ],
      chartHTML: eligible > 0 ? window.FHCharts.donutSVG([
        { label: 'Principal', value: eligible, color: '#3b82f6' },
        { label: 'Interest', value: interest, color: '#b45309' }
      ]) : '',
      copyText: [
        'HISU — Loan Eligibility',
        `Income: ${f.money(income)}${coIncome ? ` + co-applicant ${f.money(coIncome)}` : ''} | Existing EMI: ${f.money(existingEmi)}`,
        `FOIR applied: ${foir}%`,
        `Rate: ${rate}% | Tenure: ${years} yrs`,
        `Eligible Loan: ${f.money(eligible)}`,
        `Max EMI (50% FOIR): ${f.money(Math.max(0, maxEmi))}`,
        'Assumption: banks allow EMI up to 50% of income'
      ].join('\n')
    };
  }
});
