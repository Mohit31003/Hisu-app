/* js/calc/tds.js */
window.FHRegisterTool({
  id: 'tds',
  rank: 5,
  name: 'TDS Calculator',
  shortLabel: 'TDS',
  category: 'Tax',
  tag: 'Deduction',
  subtitle: 'TDS deducted & net payout amount',
  keywords: ['tds', 'tax deducted', '194', 'net amount', 'tds kitna katega', 'kata hua tax'],
  defaultPinned: false,
  isNew: true,
  ratesNeeded: true,
  tileBg: '#e8effa',
  tileFg: '#2563eb',
  iconSVG: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="13" cy="13" r="9"/><path d="M16 10l-6 6"/><circle cx="10.5" cy="10.5" r="1"/><circle cx="15.5" cy="15.5" r="1"/></svg>`,
  presets: [
    { label: '₹50k · 10%', values: { amount: 50000, rate: 10 } },
    { label: '₹1L · 10%', values: { amount: 100000, rate: 10 } },
    { label: '₹2.5L · 2%', values: { amount: 250000, rate: 2 } }
  ],
  fields: [
    { key: 'amount', label: 'Gross Payment Amount (₹)', min: 100, max: 50000000, step: 1000, default: 100000 },
    { key: 'rate', label: 'TDS Rate (%)', min: 0, max: 35, step: 0.5, default: 10 }
  ],
  calc(v) {
    const amount = Math.max(0, Number(v.amount) || 0);
    const rate = Math.max(0, Number(v.rate) || 0);

    const tdsDeducted = (amount * rate) / 100;
    const netAmount = Math.max(0, amount - tdsDeducted);

    const f = window.FHFormat;
    return {
      heroLabel: 'Net Amount Receivable',
      heroValue: f.money(netAmount),
      metrics: [
        { label: `TDS Deducted (${rate}%)`, value: f.money(tdsDeducted) },
        { label: 'Gross Amount', value: f.money(amount) }
      ],
      chartHTML: window.FHCharts.donutSVG([
        { label: 'Net Payout', value: netAmount, color: '#10b981' },
        { label: 'TDS', value: tdsDeducted, color: '#2563eb' }
      ]),
      copyText: [
        `HISU — TDS Calculator`,
        `Gross Amount: ${f.money(amount)} | TDS Rate: ${rate}%`,
        `TDS Deducted: ${f.money(tdsDeducted)}`,
        `Net Amount: ${f.money(netAmount)}`
      ].join('\n')
    };
  }
});