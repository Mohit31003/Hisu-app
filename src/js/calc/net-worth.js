/* js/calc/net-worth.js */
window.FHRegisterTool({
  id: 'net-worth',
  name: 'Net Worth Calculator',
  shortLabel: 'Net Worth',
  category: 'Planning',
  rank: 7,
  tag: 'Planning',
  subtitle: 'Everything you own minus everything you owe',
  keywords: ['net worth', 'assets liabilities', 'kul sampatti', 'balance sheet', 'property gold', 'kitna paisa hai'],
  isNew: true,
  tileBg: '#efe9fa',
  tileFg: '#7c3aed',
  iconSVG: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 3v20"/><path d="M19 7H9.5a3.5 3.5 0 000 7h7a3.5 3.5 0 010 7H6"/></svg>`,
  presets: [
    { label: 'Young professional', values: { cash: 200000, invest: 800000, property: 0, gold: 200000, loans: 500000, cards: 50000 } },
    { label: 'Home owner', values: { cash: 500000, invest: 2500000, property: 8000000, gold: 600000, loans: 5000000, cards: 0 } },
    { label: 'Just starting', values: { cash: 50000, invest: 100000, property: 0, gold: 50000, loans: 200000, cards: 20000 } }
  ],
  fields: [
    { key: 'cash', label: 'Cash & Bank (₹)', min: 0, max: 10000000, step: 10000, default: 200000 },
    { key: 'invest', label: 'Investments — MF, shares, FD (₹)', min: 0, max: 50000000, step: 10000, default: 800000 },
    { key: 'property', label: 'Property & Real Estate (₹)', min: 0, max: 100000000, step: 100000, default: 0 },
    { key: 'gold', label: 'Gold & Other Assets (₹)', min: 0, max: 10000000, step: 10000, default: 200000 },
    { key: 'loans', label: 'Loans Outstanding (₹)', min: 0, max: 100000000, step: 50000, default: 500000 },
    { key: 'cards', label: 'Credit Card Dues (₹)', min: 0, max: 5000000, step: 5000, default: 50000 }
  ],
  calc(v) {
    const f = window.FHFormat;
    const n = (k) => Math.max(0, Number(v[k]) || 0);
    const assets = n('cash') + n('invest') + n('property') + n('gold');
    const liabilities = n('loans') + n('cards');
    const net = assets - liabilities;

    return {
      heroLabel: 'Your Net Worth',
      heroValue: f.money(net),
      metrics: [
        { label: 'Total assets', value: f.money(assets) },
        { label: 'Total liabilities', value: f.money(liabilities) },
        { label: 'Debt to asset ratio', value: assets > 0 ? `${(liabilities / assets * 100).toFixed(1)}%` : '—' },
        { label: 'Liquid (cash + invest)', value: f.money(n('cash') + n('invest')) }
      ],
      chartHTML: window.FHCharts.donutSVG([
        { label: 'Assets', value: assets, color: '#10b981' },
        { label: 'Liabilities', value: liabilities, color: '#ef4444' }
      ]),
      copyText: [
        'HISU — Net Worth',
        `Assets: ${f.money(assets)}`,
        `Liabilities: ${f.money(liabilities)}`,
        `Net worth: ${f.money(net)}`
      ].join('\n')
    };
  }
});
