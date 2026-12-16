/* js/calc/income-tax.js */
window.FHRegisterTool({
  id: 'income-tax',
  rank: 1,
  name: 'Income Tax Calculator',
  shortLabel: 'Income Tax',
  category: 'Tax',
  tag: 'New Regime',
  subtitle: 'Estimated slab tax, 87A rebate & cess',
  keywords: ['income tax', 'tax slab', 'old regime', 'new regime', '87a', 'tax calculation', 'kar', 'aay kar', 'tax kitna katega', 'slab'],
  defaultPinned: false,
  isNew: true,
  ratesNeeded: true,
  tileBg: '#fbe7ec',
  tileFg: '#e11d48',
  iconSVG: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4h14v18l-3.5-2-3.5 2-3.5-2L6 22V4z"/><path d="M9.5 9.5h7"/><path d="M9.5 13.5h5"/></svg>`,
  modes: [
    { value: 'new', label: 'New Regime' },
    { value: 'old', label: 'Old Regime' }
  ],
  presets: [
    { label: '₹6.5L Income', values: { income: 650000, deductions: 75000 } },
    { label: '₹10L Income', values: { income: 1000000, deductions: 75000 } },
    { label: '₹18L Income', values: { income: 1800000, deductions: 150000 } }
  ],
  fields: [
    { key: 'income', label: 'Annual Gross Income (₹)', min: 0, max: 10000000, step: 25000, default: 1000000 },
    { key: 'deductions', label: 'Deductions / Std. Ded. (₹)', min: 0, max: 2500000, step: 25000, default: 75000 },
    { key: 'age', label: 'Age Group (old regime)', type: 'select', default: 'below60', hint: 'Senior citizens get a higher basic exemption limit', options: [
      { value: 'below60', label: 'Below 60' },
      { value: '60to80', label: '60 to 80 (Senior)' },
      { value: 'above80', label: 'Above 80 (Super Senior)' }
    ] }
  ],
  calc(v) {
    const income = Math.max(0, Number(v.income) || 0);
    const deductions = Math.max(0, Number(v.deductions) || 0);
    const mode = v.mode === 'old' ? 'old' : 'new';

    const taxable = Math.max(0, income - deductions);
    const R = window.FHRates;
    const cessPct = (R ? R.get('tax.cess', 4) : 4) / 100;

    // slab list rates.json se (fallback: bundled / hardcoded)
    function slabTax(amount, slabs, startAt) {
      let tax = 0;
      let prev = startAt || 0;
      for (const s of slabs) {
        const upto = (s.upto === null || s.upto === undefined) ? Infinity : s.upto;
        if (amount > prev) tax += (Math.min(amount, upto) - prev) * (s.rate / 100);
        prev = upto;
        if (amount <= upto) break;
      }
      return Math.max(0, tax);
    }

    let baseTax = 0;

    if (mode === 'new') {
      const rebateLimit = R ? R.get('tax.newRegimeRebateLimit', 1200000) : 1200000;
      const slabs = (R && R.get('tax.newRegimeSlabs', null)) || [
        { upto: 400000, rate: 0 }, { upto: 800000, rate: 5 }, { upto: 1200000, rate: 10 },
        { upto: 1600000, rate: 15 }, { upto: 2000000, rate: 20 }, { upto: 2400000, rate: 25 },
        { upto: null, rate: 30 }
      ];
      baseTax = taxable <= rebateLimit ? 0 : slabTax(taxable, slabs, 0);
    } else {
      const exemption = R
        ? R.get(`tax.oldRegimeExemption.${v.age === 'above80' ? 'above80' : (v.age === '60to80' ? '60to80' : 'below60')}`, 250000)
        : (v.age === 'above80' ? 500000 : (v.age === '60to80' ? 300000 : 250000));
      const rebateLimit = R ? R.get('tax.rebate87aLimit', 500000) : 500000;
      const slabs = (R && R.get('tax.oldRegimeSlabs', null)) || [
        { upto: 500000, rate: 5 }, { upto: 1000000, rate: 20 }, { upto: null, rate: 30 }
      ];
      baseTax = taxable <= rebateLimit ? 0 : slabTax(taxable, slabs, exemption);
    }

    // surcharge (income ke hisaab se, new regime me max 25%)
    const surchargeSlabs = (R && R.get('tax.surcharge', null)) || [
      { above: 5000000, rate: 10 }, { above: 10000000, rate: 15 },
      { above: 20000000, rate: 25 }, { above: 50000000, rate: 37 }
    ];
    const surchargeCap = mode === 'new'
      ? (R ? R.get('tax.surchargeCapNewRegime', 25) : 25)
      : 37;
    let surchargeRate = 0;
    surchargeSlabs.forEach((s) => { if (income > s.above) surchargeRate = s.rate; });
    surchargeRate = Math.min(surchargeRate, surchargeCap);
    const surcharge = baseTax * (surchargeRate / 100);

    const cess = (baseTax + surcharge) * cessPct;
    const totalTax = baseTax + surcharge + cess;
    const netIncome = Math.max(0, income - totalTax);

    const f = window.FHFormat;
    return {
      heroLabel: 'Estimated Annual Tax',
      heroValue: f.money(totalTax),
      metrics: [
        { label: 'Taxable Income', value: f.money(taxable) },
        ...(surchargeRate > 0 ? [{ label: 'Surcharge (' + surchargeRate + '%)', value: f.money(surcharge) }] : []),
        { label: 'Net Take-Home', value: f.money(netIncome) }
      ],
      chartHTML: window.FHCharts.donutSVG([
        { label: 'Net Income', value: netIncome, color: '#10b981' },
        { label: 'Tax + Cess', value: totalTax, color: '#e11d48' }
      ]),
      copyText: [
        `HISU — Income Tax (${mode.toUpperCase()} Regime)`,
        `Gross Income: ${f.money(income)} | Deductions: ${f.money(deductions)}`,
        `Age group: ${v.age === 'above80' ? 'Above 80' : (v.age === '60to80' ? '60-80' : 'Below 60')}`,
        `Taxable Income: ${f.money(taxable)}`,
        `Estimated Tax (incl. ${(cessPct * 100).toFixed(0)}% cess): ${f.money(totalTax)}`,
        `Net Income: ${f.money(netIncome)}`
      ].join('\n')
    };
  }
});
