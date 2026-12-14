/* js/calc/swp.js */
window.FHRegisterTool({
  id: 'swp',
  name: 'SWP Calculator',
  shortLabel: 'SWP',
  tileLabel: 'SWP Calculator',
  rank: 4,
  category: 'Investment',
  tag: 'Income',
  subtitle: 'Monthly withdrawal & final balance',
  keywords: ['swp', 'withdrawal', 'pension', 'monthly income', 'mutual fund', 'corpus'],
  defaultPinned: false,
  isNew: false,
  tileBg: '#e8f3ee',
  tileFg: '#10b981',
  iconSVG: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l3-7 4 14 3-7h4"/></svg>`,
  presets: [
    { label: '₹10L · ₹8k/m', values: { corpus: 1000000, withdrawal: 8000, rate: 10, years: 10 } },
    { label: '₹25L · ₹18k/m', values: { corpus: 2500000, withdrawal: 18000, rate: 10, years: 15 } },
    { label: '₹50L · ₹35k/m', values: { corpus: 5000000, withdrawal: 35000, rate: 11, years: 20 } }
  ],
  fields: [
    { key: 'corpus', label: 'Total Investment (₹)', min: 50000, max: 50000000, step: 50000, default: 1500000 },
    { key: 'withdrawal', label: 'Monthly Withdrawal (₹)', min: 1000, max: 500000, step: 1000, default: 12000 },
    { key: 'rate', label: 'Expected Return (% p.a.)', min: 1, max: 25, step: 0.5, default: 10 },
    { key: 'years', label: 'Time Period (Years)', min: 1, max: 35, step: 1, default: 10 }
  ],
  calc(v) {
    const corpus = Math.max(0, Number(v.corpus) || 0);
    const withdrawal = Math.max(0, Number(v.withdrawal) || 0);
    const rate = Math.max(0, Number(v.rate) || 0);
    const years = Math.max(1, Number(v.years) || 1);

    const months = years * 12;
    const r = rate / 12 / 100;
    let balance = corpus;
    let totalWithdrawn = 0;

    for (let i = 0; i < months; i++) {
      balance = balance * (1 + r) - withdrawal;
      if (balance <= 0) {
        totalWithdrawn += Math.max(0, balance + withdrawal);
        balance = 0;
        break;
      }
      totalWithdrawn += withdrawal;
    }

    const f = window.FHFormat;
    return {
      heroLabel: 'Final Remaining Value',
      heroValue: f.money(balance),
      metrics: [
        { label: 'Initial Corpus', value: f.money(corpus) },
        { label: 'Total Withdrawn', value: f.money(totalWithdrawn) }
      ],
      chartHTML: window.FHCharts.donutSVG([
        { label: 'Withdrawn', value: totalWithdrawn, color: '#3b82f6' },
        { label: 'Remaining', value: balance, color: '#10b981' }
      ]),
      copyText: [
        `HISU — SWP Calculator`,
        `Corpus: ${f.money(corpus)} | Withdrawal: ${f.money(withdrawal)}/mo | Return: ${rate}% | Tenure: ${years} yrs`,
        `Total Withdrawn: ${f.money(totalWithdrawn)}`,
        `Final Balance: ${f.money(balance)}`
      ].join('\n')
    };
  }
});