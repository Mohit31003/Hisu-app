/* js/calc/ssy.js */
window.FHRegisterTool({
  id: 'ssy',
  rank: 4,
  name: 'SSY Calculator',
  shortLabel: 'SSY',
  category: 'Savings',
  tag: 'Girl Child',
  subtitle: 'Sukanya Samriddhi maturity & deposits',
  keywords: ['ssy', 'sukanya samriddhi', 'beti ki bachat', 'girl child', 'beti ke naam', 'sukanya yojana'],
  defaultPinned: false,
  isNew: true,
  ratesNeeded: true,
  ratePath: 'savings.ssy.rate',
  tileBg: '#fbe7ec',
  tileFg: '#e11d48',
  iconSVG: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 21s-7.5-4.7-7.5-10.3A4.3 4.3 0 0 1 13 8.1a4.3 4.3 0 0 1 7.5 2.6C20.5 16.3 13 21 13 21z"/></svg>`,
  presets: [
    { label: '₹50k/yr · 8.2%', values: { yearly: 50000, rate: 8.2 } },
    { label: '₹1L/yr · 8.2%', values: { yearly: 100000, rate: 8.2 } },
    { label: '₹1.5L/yr · 8.2%', values: { yearly: 150000, rate: 8.2 } }
  ],
  fields: [
    { key: 'yearly', label: 'Yearly Deposit (₹)', min: 250, max: 150000, step: 500, default: 100000 },
    { key: 'childAge', label: "Daughter’s Current Age (years)", min: 0, max: 10, step: 1, default: 1, hint: 'Deposits for 15 years; the account matures at 21 years' },
    { key: 'rate', label: 'SSY Rate (%)', locked: true, source: 'savings.ssy.rate', default: 8.2 }
  ],
  calc(v) {
    const yearly = Math.max(0, Number(v.yearly) || 0);
    const rate = Number(v.rate) > 0
      ? Number(v.rate)
      : window.FHRates.get('savings.ssy.rate', 8.2);

    const childAge = Math.max(0, Math.min(10, Number(v.childAge) || 0));
    const depositYears = Math.max(1, Math.min(15, 21 - childAge));
    const maturityYears = 21;
    let balance = 0;
    for (let yr = 1; yr <= maturityYears; yr++) {
      if (yr <= depositYears) balance += yearly;
      balance *= 1 + rate / 100;
    }
    const invested = yearly * depositYears;
    const interest = Math.max(0, balance - invested);

    const f = window.FHFormat;
    return {
      heroLabel: 'SSY Maturity (21 Yrs)',
      heroValue: f.money(balance),
      metrics: [
        { label: `Total Deposited (${depositYears}Y)`, value: f.money(invested) },
        { label: 'Interest Earned', value: f.money(interest) }
      ],
      chartHTML: window.FHCharts.donutSVG([
        { label: 'Deposited', value: invested, color: '#e11d48' },
        { label: 'Interest', value: interest, color: '#10b981' }
      ]),
      copyText: [
        `HISU — SSY Calculator`,
        `Yearly Deposit (15 yrs): ${f.money(yearly)} | Rate: ${rate}%`,
        `Total Deposited: ${f.money(invested)}`,
        `Interest Earned: ${f.money(interest)}`,
        `Maturity (21 yrs): ${f.money(balance)}`,
        `Rate source: ${window.FHRates.get('savings.ssy.rate', 8.2)}% (updated ${window.FHRates.updatedOn()})`
      ].join('\n')
    };
  }
});
