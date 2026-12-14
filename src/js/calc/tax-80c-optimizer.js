/* js/calc/tax-80c-optimizer.js */
window.FHRegisterTool({
  id: 'tax-80c-optimizer',
  name: '80C Tax Saving Optimizer',
  shortLabel: '80C Optimizer',
  category: 'Tax',
  rank: 6,
  tag: 'Tax',
  subtitle: 'How much more to invest to save tax',
  keywords: ['80c', 'tax saving', 'tax bachao', 'deduction', 'elss', 'ppf tax', 'kitna invest karun'],
  isNew: true,
  tileBg: '#e8effa',
  tileFg: '#2563eb',
  iconSVG: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 3l8 4v7c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7l8-4z"/><path d="M9.5 13l2.5 2.5 4.5-5"/></svg>`,
  presets: [
    { label: '30% slab · ₹0 used', values: { used80c: 0, slab: 30 } },
    { label: '30% slab · ₹50k used', values: { used80c: 50000, slab: 30 } },
    { label: '20% slab · ₹0 used', values: { used80c: 0, slab: 20 } }
  ],
  fields: [
    { key: 'used80c', label: '80C Already Used This Year (₹)', min: 0, max: 150000, step: 5000, default: 0 },
    { key: 'slab', label: 'Your Tax Slab (%)', min: 5, max: 30, step: 5, default: 30 }
  ],
  calc(v) {
    const f = window.FHFormat;
    const used = Math.max(0, Math.min(150000, Number(v.used80c) || 0));
    const slab = Math.max(0, Number(v.slab) || 0);
    const limit = 150000;
    const remaining = Math.max(0, limit - used);
    const cess = 1.04;                                  // 4% health & education cess
    const saved = remaining * slab / 100 * cess;

    return {
      heroLabel: 'Tax You Can Still Save',
      heroValue: f.money(saved),
      metrics: [
        { label: '80C room left', value: f.money(remaining) },
        { label: 'Already used', value: f.money(used) },
        { label: 'Effective return on last rupee', value: `${slab}%` },
        { label: 'Total 80C limit', value: f.money(limit) }
      ],
      chartHTML: window.FHCharts.donutSVG([
        { label: 'Used', value: used, color: '#2563eb' },
        { label: 'Room left', value: remaining, color: '#10b981' }
      ]),
      copyText: [
        'HISU — 80C Optimizer',
        `80C used: ${f.money(used)} of ${f.money(limit)}`,
        `Slab: ${slab}%`,
        `Remaining room: ${f.money(remaining)}`,
        `Tax you can still save: ${f.money(saved)} (cess included)`
      ].join('\n')
    };
  }
});
