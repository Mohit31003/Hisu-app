/* js/calc/post-office-mis.js */
window.FHRegisterTool({
  id: 'post-office-mis',
  name: 'Post Office MIS Calculator',
  shortLabel: 'PO MIS',
  category: 'Savings',
  rank: 8,
  tag: 'Post Office',
  subtitle: 'Monthly interest payout on your deposit',
  keywords: ['post office mis', 'monthly income scheme', 'mis', 'post office scheme', 'monthly interest', 'dak ghar'],
  isNew: true,
  tileBg: '#e6f4f1',
  tileFg: '#0f766e',
  iconSVG: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="20" height="14" rx="2"/><path d="M3 8l10 7 10-7"/></svg>`,
  presets: [
    { label: '₹4.5L · 7.4%', values: { deposit: 450000, rate: 7.4 } },
    { label: '₹9L · 7.4%', values: { deposit: 900000, rate: 7.4 } },
    { label: '₹15L (joint) · 7.4%', values: { deposit: 1500000, rate: 7.4 } }
  ],
  fields: [
    { key: 'deposit', label: 'Deposit Amount (₹)', min: 1000, max: 1500000, step: 5000, default: 900000 },
    { key: 'rate', label: 'PO MIS Rate (%)', locked: true, source: 'savings.mis.rate', default: 7.4 }
  ],
  calc(v) {
    const f = window.FHFormat;
    const deposit = Math.max(0, Number(v.deposit) || 0);
    const rate = Number(v.rate) > 0
      ? Number(v.rate)
      : window.FHRates.get('savings.mis.rate', 7.4);

    const monthly = deposit * rate / 1200;
    const yearly = monthly * 12;
    const totalInterest = monthly * 60;      // 5-year term

    return {
      heroLabel: 'Monthly Interest Payout',
      heroValue: f.money(monthly),
      metrics: [
        { label: 'Yearly income', value: f.money(yearly) },
        { label: 'Total interest (5 yrs)', value: f.money(totalInterest) },
        { label: 'Deposit returned at maturity', value: f.money(deposit) },
        { label: 'Single account limit', value: '₹9,00,000' }
      ],
      chartHTML: window.FHCharts.donutSVG([
        { label: 'Your deposit', value: deposit, color: '#0f766e' },
        { label: 'Total interest', value: totalInterest, color: '#10b981' }
      ]),
      copyText: [
        'HISU — Post Office MIS',
        `Deposit: ${f.money(deposit)} | Rate: ${rate}%`,
        `Monthly payout: ${f.money(monthly)}`,
        `Total interest over 5 years: ${f.money(totalInterest)}`,
        'Confirm the current rate with your post office',
        `Rate source: ${window.FHRates.get('savings.mis.rate', 7.4)}% (updated ${window.FHRates.updatedOn()})`
      ].join('\n')
    };
  }
});
