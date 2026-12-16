/* js/calc/capital-gains.js */
window.FHRegisterTool({
  id: 'capital-gains',
  rank: 4,
  name: 'Capital Gains Calculator',
  shortLabel: 'Capital Gains',
  category: 'Tax',
  tag: 'STCG / LTCG',
  subtitle: 'Estimated gain & tax on sale of asset',
  keywords: ['capital gains', 'stcg', 'ltcg', 'shares', 'property', 'tax on profit', 'munafa par tax', 'shares becha', 'ghar becha'],
  defaultPinned: false,
  isNew: true,
  ratesNeeded: true,
  tileBg: '#efe9fa',
  tileFg: '#7c3aed',
  iconSVG: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19l6-6 4 4 8-9"/><path d="M17 8h5v5"/></svg>`,
  presets: [
    { label: '₹2L → ₹3.5L', values: { buyPrice: 200000, sellPrice: 350000 } },
    { label: '₹5L → ₹8L', values: { buyPrice: 500000, sellPrice: 800000 } },
    { label: '₹10L → ₹16L', values: { buyPrice: 1000000, sellPrice: 1600000 } }
  ],
  fields: [
    { key: 'buyPrice', label: 'Buy / Cost Price (₹)', min: 0, max: 100000000, step: 10000, default: 200000 },
    { key: 'sellPrice', label: 'Sell / Sale Value (₹)', min: 0, max: 100000000, step: 10000, default: 350000 },
    { key: 'holdingMonths', label: 'How long did you hold it? (months)', min: 1, max: 360, step: 1, default: 18, hint: 'Equity: 12 months se zyada = LTCG. Property/Gold: 24 months se zyada = LTCG.' },
    { key: 'slab', label: 'Your Tax Slab % (for debt funds)', type: 'select', default: '30', options: [
      { value: '0', label: '0%' }, { value: '5', label: '5%' }, { value: '10', label: '10%' },
      { value: '15', label: '15%' }, { value: '20', label: '20%' }, { value: '30', label: '30%' }
    ], hint: 'Debt fund gains are taxed at your slab rate' },
    { key: 'asset', label: 'Asset Type', type: 'select', default: 'equity', hint: 'LTCG up to 1.25 lakh is tax-free on equity', options: [
      { value: 'equity', label: 'Shares / Equity Mutual Fund' },
      { value: 'property', label: 'Property / Real Estate' },
      { value: 'gold', label: 'Gold / SGB' },
      { value: 'debt', label: 'Debt Fund / FD' }
    ] }
  ],
  calc(v) {
    const buyPrice = Math.max(0, Number(v.buyPrice) || 0);
    const sellPrice = Math.max(0, Number(v.sellPrice) || 0);
    const asset = v.asset || 'equity';
    const months = Math.max(1, Number(v.holdingMonths) || 12);
    const gain = sellPrice - buyPrice;

    // holding period se long/short decide hota hai
    const longTermMonths = asset === 'equity' ? 12 : 24;
    const isStcg = asset === 'debt' ? true : months < longTermMonths;

    let rate, exemption;
    const slabRate = Math.max(0, Math.min(30, Number(v.slab) || 30)) / 100;
    if (asset === 'debt') { rate = slabRate; exemption = 0; }
    else if (isStcg) { rate = 0.20; exemption = 0; }
    else if (asset === 'equity') { rate = 0.125; exemption = 125000; }
    else { rate = 0.125; exemption = 0; }

    const taxableGain = gain > 0 ? Math.max(0, gain - exemption) : 0;
    const estTax = taxableGain * rate;

    const f = window.FHFormat;
    return {
      heroLabel: gain >= 0 ? 'Capital Gain' : 'Capital Loss',
      heroValue: f.money(gain),
      metrics: [
        { label: `${isStcg ? 'STCG' : 'LTCG'} tax @ ${(rate * 100).toFixed(1)}%`, value: f.money(estTax) },
        { label: `Held ${months} months`, value: isStcg ? 'Short-term' : 'Long-term' },
        { label: 'Net Gain After Tax', value: f.money(gain - estTax) }
      ],
      chartHTML: window.FHCharts.donutSVG([
        { label: 'Net Gain', value: Math.max(0, gain - estTax), color: '#10b981' },
        { label: 'Est. Tax', value: estTax, color: '#7c3aed' }
      ]),
      copyText: [
        `HISU — Capital Gains (${isStcg ? 'STCG' : 'LTCG'} · ${asset})`,
        `Held: ${months} months · ${asset} (${isStcg ? 'short-term' : 'long-term'})`,
        `Rate applied: ${(rate * 100).toFixed(1)}%${exemption ? ` · exemption ₹${exemption}` : ''}`,
        `Buy: ${f.money(buyPrice)} | Sell: ${f.money(sellPrice)}`,
        `Capital Gain: ${f.money(gain)} | Est. Tax: ${f.money(estTax)}`
      ].join('\n')
    };
  }
});
