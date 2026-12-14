/* js/calc/rent-vs-buy.js */
window.FHRegisterTool({
  id: 'rent-vs-buy',
  name: 'Rent vs Buy Calculator',
  shortLabel: 'Rent vs Buy',
  category: 'Planning',
  rank: 6,
  tag: 'Decision',
  subtitle: 'Buying vs renting — which costs you less',
  keywords: ['rent vs buy', 'ghar lena', 'kiraya', 'buy or rent', 'home purchase', 'property'],
  isNew: true,
  tileBg: '#efe9fa',
  tileFg: '#7c3aed',
  iconSVG: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12l6-5 5 4"/><path d="M6 11v10h9V11"/><path d="M17 21V8h6v13"/><path d="M20 11h.01"/><path d="M20 15h.01"/></svg>`,
  presets: [
    { label: '₹80L flat · ₹25k rent', values: { price: 8000000, downPct: 20, rate: 9, loanYears: 20, rent: 25000, years: 10 } },
    { label: '₹1.5Cr · ₹40k rent', values: { price: 15000000, downPct: 25, rate: 8.5, loanYears: 20, rent: 40000, years: 10 } },
    { label: '₹50L · ₹15k rent', values: { price: 5000000, downPct: 15, rate: 9, loanYears: 15, rent: 15000, years: 7 } }
  ],
  fields: [
    { key: 'price', label: 'Property Price (₹)', min: 1000000, max: 50000000, step: 500000, default: 8000000 },
    { key: 'downPct', label: 'Down Payment (%)', min: 5, max: 60, step: 1, default: 20 },
    { key: 'rate', label: 'Home Loan Rate (%)', min: 6, max: 15, step: 0.25, default: 9 },
    { key: 'loanYears', label: 'Loan Tenure (Years)', min: 5, max: 30, step: 1, default: 20 },
    { key: 'rent', label: 'Current Monthly Rent (₹)', min: 2000, max: 500000, step: 1000, default: 25000 },
    { key: 'years', label: 'Comparison Period (Years)', min: 1, max: 30, step: 1, default: 10 },
    { key: 'maintenance', label: 'Monthly Maintenance (₹)', min: 0, max: 50000, step: 500, default: 3000 },
    { key: 'propertyTaxPct', label: 'Yearly Property Tax (% of price)', min: 0, max: 3, step: 0.1, default: 0.5, advanced: true },
    { key: 'taxBenefit', label: 'Tax benefit on home loan interest (24b)', type: 'toggle', default: true, advanced: true }
  ],
  calc(v) {
    const f = window.FHFormat;
    const price = Math.max(0, Number(v.price) || 0);
    const downPct = Math.max(0, Number(v.downPct) || 0);
    const rate = Math.max(0, Number(v.rate) || 0);
    const loanYears = Math.max(1, Number(v.loanYears) || 1);
    const rent = Math.max(0, Number(v.rent) || 0);
    const years = Math.max(1, Number(v.years) || 1);

    const down = price * downPct / 100;
    const loan = Math.max(0, price - down);
    const r = rate / 1200;
    const n = loanYears * 12;
    const emi = loan === 0 ? 0 : (r === 0 ? loan / n : loan * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1));
    const emiMonths = Math.min(n, years * 12);
    const paidEmi = emi * emiMonths;
    // loan jo abhi bhi bacha hua hai (agar tenure khatam nahi hua)
    const outstanding = r === 0
      ? Math.max(0, loan - (emi * emiMonths))
      : Math.max(0, loan * Math.pow(1 + r, emiMonths) - emi * ((Math.pow(1 + r, emiMonths) - 1) / r));
    const maintenance = Math.max(0, Number(v.maintenance) || 0);
    const propertyTaxPct = Math.max(0, Number(v.propertyTaxPct) || 0);
    const propertyTax = price * propertyTaxPct / 100 * years;
    const upkeep = maintenance * 12 * years;
    const interestPaid = Math.max(0, paidEmi - (loan - outstanding));
    const taxSaving = v.taxBenefit ? Math.min(interestPaid, 200000 * years) * 0.30 : 0;

    const buyOutflow = down + paidEmi + outstanding + propertyTax + upkeep - taxSaving;
    const propertyValue = price * Math.pow(1.06, years);          // 6% appreciation assumed
    const buyNetCost = buyOutflow - propertyValue;

    let rentOutflow = 0;
    let monthlyRent = rent;
    for (let y = 0; y < years; y++) {
      rentOutflow += monthlyRent * 12;
      monthlyRent *= 1.08;                                        // 8% rent increase assumed
    }
    const diff = Math.abs(buyNetCost - rentOutflow);
    const cheaper = buyNetCost <= rentOutflow ? 'Buying' : 'Renting';

    return {
      heroLabel: 'Cheaper Over the Period',
      heroValue: `${cheaper} — ${f.money(diff)} less`,
      metrics: [
        { label: 'Buy: net cost', value: f.money(buyNetCost) },
        { label: 'Rent: total paid', value: f.money(rentOutflow) },
        { label: 'Monthly EMI', value: f.money(emi) },
        { label: 'Loan left at the end', value: f.money(outstanding) },
        { label: 'Maintenance + property tax', value: f.money(upkeep + propertyTax) }
      ],
      chartHTML: window.FHCharts.donutSVG([
        { label: 'Buy net cost', value: Math.max(0, buyNetCost), color: '#7c3aed' },
        { label: 'Rent total', value: rentOutflow, color: '#0f766e' }
      ]),
      copyText: [
        'HISU — Rent vs Buy',
        `Property: ${f.money(price)} | Down: ${downPct}% | Loan: ${rate}% for ${loanYears} yrs`,
        `Rent: ${f.money(rent)}/month | Period: ${years} yrs`,
        `Buy net cost: ${f.money(buyNetCost)}`,
        `Rent total: ${f.money(rentOutflow)}`,
        `Cheaper: ${cheaper} by ${f.money(diff)}`,
        `Loan outstanding at the end: ${f.money(outstanding)}`,
        `Maintenance + property tax: ${f.money(upkeep + propertyTax)}${taxSaving ? ' | 24b tax saving: ' + f.money(taxSaving) : ''}`,
        'Assumptions: 6% property appreciation, 8% yearly rent increase'
      ].join('\n')
    };
  }
});
