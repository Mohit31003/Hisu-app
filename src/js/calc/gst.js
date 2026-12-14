/* js/calc/gst.js */
window.FHRegisterTool({
  id: 'gst',
  name: 'GST Calculator',
  shortLabel: 'GST',
  rank: 2,
  category: 'Tax',
  tag: 'Incl / Excl',
  subtitle: 'Add or extract GST with CGST/SGST',
  keywords: ['gst', 'tax', 'cgst', 'sgst', 'inclusive', 'exclusive', 'invoice', 'kar', 'gst ka hisaab', 'bill ka tax' ],
  defaultPinned: true,
  isNew: false,
  tileBg: '#e8effa',
  tileFg: '#2563eb',
  iconSVG: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="16" height="18" rx="2"/><path d="M9 9h8"/><path d="M9 13h8"/><path d="M9 17h5"/></svg>`,
  modes: [
    { value: 'exclusive', label: 'Exclusive (Add GST)' },
    { value: 'inclusive', label: 'Inclusive (Extract)' }
  ],
  presets: [
    { label: '₹1,000 · 18%', values: { amount: 1000, rate: 18 } },
    { label: '₹5,000 · 12%', values: { amount: 5000, rate: 12 } },
    { label: '₹10,000 · 28%', values: { amount: 10000, rate: 28 } }
  ],
  fields: [
    { key: 'amount', label: 'Amount (₹)', min: 1, max: 10000000, step: 10, default: 1000 },
    { key: 'rate', label: 'GST Rate (%)', min: 0, max: 40, step: 1, default: 18 }
  ],
  calc(v) {
    const amount = Math.max(0, Number(v.amount) || 0);
    const rate = Math.max(0, Number(v.rate) || 0);
    const mode = v.mode === 'inclusive' ? 'inclusive' : 'exclusive';

    let baseAmount = amount;
    let gstAmount = 0;
    let totalAmount = amount;

    if (mode === 'exclusive') {
      gstAmount = (amount * rate) / 100;
      totalAmount = amount + gstAmount;
    } else {
      baseAmount = rate === 0 ? amount : amount / (1 + rate / 100);
      gstAmount = Math.max(0, amount - baseAmount);
      totalAmount = amount;
    }

    const halfGst = gstAmount / 2;
    const f = window.FHFormat;

    return {
      heroLabel: mode === 'exclusive' ? 'Total Amount (Incl. GST)' : 'Net Base Amount (Excl. GST)',
      heroValue: f.money(mode === 'exclusive' ? totalAmount : baseAmount),
      metrics: [
        { label: `GST (${rate}%)`, value: f.money(gstAmount) },
        { label: 'CGST / SGST Split', value: `${f.money(halfGst)} each` }
      ],
      chartHTML: window.FHCharts.donutSVG([
        { label: 'Base', value: baseAmount, color: '#2563eb' },
        { label: 'GST', value: gstAmount, color: '#10b981' }
      ]),
      copyText: [
        `HISU — GST Calculator (${mode.toUpperCase()})`,
        `Base Amount: ${f.money(baseAmount)}`,
        `GST (${rate}%): ${f.money(gstAmount)} (CGST ${f.money(halfGst)} + SGST ${f.money(halfGst)})`,
        `Total Amount: ${f.money(totalAmount)}`
      ].join('\n')
    };
  }
});