/* js/calc/loan-emi.js */
window.FHRegisterTool({
  id: 'loan-emi',
  name: 'Loan EMI Calculator',
  shortLabel: 'Loan EMI',
  rank: 1,
  category: 'Loan',
  tag: 'EMI',
  subtitle: 'Monthly installment & interest split',
  keywords: ['emi', 'loan', 'home loan', 'car loan', 'personal loan', 'interest', 'installment', 'kist', 'karza', 'byaj', 'loan ki kist', 'gharelu karza', 'loan ka byaj' ],
  defaultPinned: true,
  isNew: false,
  tileBg: '#faeee0',
  tileFg: '#b45309',
  iconSVG: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11.5 13 4l9 7.5"/><path d="M6.5 10V21h13V10"/><path d="M11 21v-6h4v6"/></svg>`,
  presets: [
    { label: '₹10L · 5Y', values: { principal: 1000000, rate: 8.5, years: 5 } },
    { label: '₹25L · 15Y', values: { principal: 2500000, rate: 8.75, years: 15 } },
    { label: '₹50L · 20Y', values: { principal: 5000000, rate: 9, years: 20 } }
  ],
  fields: [
    { key: 'principal', label: 'Loan Amount (₹)', min: 10000, max: 50000000, step: 10000, default: 1500000 },
    { key: 'rate', label: 'Interest Rate (% p.a.)', min: 1, max: 25, step: 0.1, default: 9 },
    { key: 'years', label: 'Tenure (Years)', min: 1, max: 30, step: 1, default: 10 }
  ],
  calc(v) {
    const principal = Math.max(0, Number(v.principal) || 0);
    const rate = Math.max(0, Number(v.rate) || 0);
    const years = Math.max(1, Number(v.years) || 1);

    const months = years * 12;
    const r = rate / 12 / 100;
    const emi = r === 0
      ? principal / months
      : (principal * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);
    const totalPayable = emi * months;
    const totalInterest = Math.max(0, totalPayable - principal);

    const f = window.FHFormat;
    return {
      heroLabel: 'Monthly EMI',
      heroValue: f.money(emi),
      metrics: [
        { label: 'Principal Amount', value: f.money(principal) },
        { label: 'Total Interest', value: f.money(totalInterest) }
      ],
      chartHTML: window.FHCharts.donutSVG([
        { label: 'Principal', value: principal, color: '#3b82f6' },
        { label: 'Interest', value: totalInterest, color: '#f59e0b' }
      ]),
      copyText: [
        `HISU — Loan EMI Calculator`,
        `Loan: ${f.money(principal)} | Rate: ${rate}% | Tenure: ${years} yrs`,
        `Monthly EMI: ${f.money(emi)}`,
        `Total Interest: ${f.money(totalInterest)}`,
        `Total Payable: ${f.money(totalPayable)}`
      ].join('\n')
    };
  }
});