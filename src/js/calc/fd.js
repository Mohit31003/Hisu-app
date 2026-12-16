/* js/calc/fd.js */
window.FHRegisterTool({
  id: 'fd',
  name: 'FD Calculator',
  shortLabel: 'FD',
  rank: 1,
  category: 'Savings',
  tag: 'Fixed',
  subtitle: 'Fixed Deposit maturity & interest',
  keywords: ['fd', 'fixed deposit', 'bank', 'interest', 'maturity', 'saving', 'byaj', 'fd ka byaj', 'bank me paisa', 'mudati jama' ],
  defaultPinned: false,
  isNew: false,
  tileBg: '#e6f4f1',
  tileFg: '#0f766e',
  iconSVG: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 4 4 9h18L13 4z"/><path d="M6 9v10"/><path d="M10.6 9v10"/><path d="M15.4 9v10"/><path d="M20 9v10"/><path d="M3.5 22h19"/></svg>`,
  presets: [
    { label: '₹1L · 1Y', values: { principal: 100000, rate: 7, years: 1 } },
    { label: '₹5L · 3Y', values: { principal: 500000, rate: 7.25, years: 3 } },
    { label: '₹10L · 5Y', values: { principal: 1000000, rate: 7.5, years: 5 } }
  ],
  fields: [
    { key: 'principal', label: 'Deposit Amount (₹)', min: 5000, max: 10000000, step: 5000, default: 100000 },
    { key: 'rate', label: 'Interest Rate (% p.a.)', min: 1, max: 15, step: 0.25, default: 7.25 },
    { key: 'years', label: 'Tenure — Years', min: 0, max: 20, step: 1, default: 3 },
    { key: 'months', label: 'Tenure — Months', min: 0, max: 11, step: 1, default: 0 },
    { key: 'days', label: 'Tenure — Days', min: 0, max: 30, step: 1, default: 0 },
    { key: 'senior', label: 'Senior Citizen (+0.50%)', type: 'toggle', default: false },
    { key: 'payout', label: 'Interest Option', type: 'select', default: 'cumulative', options: [
      { value: 'cumulative', label: 'Cumulative (paid at maturity)' },
      { value: 'monthly', label: 'Monthly payout' }
    ] }
  ],
  calc(v) {
    const principal = Math.max(0, Number(v.principal) || 0);
    const rate = Math.max(0, Number(v.rate) || 0);
    // years + months + days ko saal me badlo
    const yearsRaw = (Number(v.years) || 0) + (Number(v.months) || 0) / 12 + (Number(v.days) || 0) / 365;
    const years = Math.max(1 / 365, yearsRaw || 1);
    const tenureText = [
      Number(v.years) ? Number(v.years) + 'y' : '',
      Number(v.months) ? Number(v.months) + 'm' : '',
      Number(v.days) ? Number(v.days) + 'd' : ''
    ].filter(Boolean).join(' ') || (Math.round(years * 12) + 'm');

    const effRate = rate + (v.senior ? 0.5 : 0);
    const isPayout = v.payout === 'monthly';

    const n = 4;
    const maturity = principal * Math.pow(1 + effRate / 100 / n, n * years);
    const totalInterest = Math.max(0, maturity - principal);
    const monthlyInterest = principal * effRate / 1200;

    const f = window.FHFormat;
    return {
      heroLabel: isPayout ? 'Monthly Interest Payout' : 'FD Maturity Amount',
      heroValue: f.money(isPayout ? monthlyInterest : maturity),
      metrics: [
        { label: isPayout ? 'Yearly payout' : 'Principal Invested', value: f.money(isPayout ? monthlyInterest * 12 : principal) },
        { label: isPayout ? 'Deposit returned at maturity' : 'Total Interest', value: f.money(isPayout ? principal : totalInterest) },
        { label: 'Rate applied', value: `${effRate.toFixed(2)}%${v.senior ? ' (senior)' : ''}` },
        { label: isPayout ? 'Total payout over tenure' : 'Effective gain', value: f.money(isPayout ? monthlyInterest * 12 * years : totalInterest) }
      ],
      chartHTML: window.FHCharts.donutSVG([
        { label: 'Principal', value: principal, color: '#3b82f6' },
        { label: 'Interest', value: totalInterest, color: '#10b981' }
      ]),
      copyText: [
        `HISU — FD Calculator`,
        `Deposit: ${f.money(principal)} | Rate: ${effRate}%${v.senior ? ' (senior citizen)' : ''} | Tenure: ${tenureText}`,
        `Total Interest: ${f.money(totalInterest)}`,
        isPayout ? `Monthly payout: ${f.money(monthlyInterest)}` : `Maturity Amount: ${f.money(maturity)}`
      ].join('\n')
    };
  }
});
