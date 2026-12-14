/* js/calc/stepup-sip.js */
window.FHRegisterTool({
  id: 'stepup-sip',
  rank: 2,
  name: 'Step-up SIP Calculator',
  shortLabel: 'Step-up SIP',
  category: 'Investment',
  tag: 'Top-up',
  subtitle: 'Annual step-up SIP vs standard SIP',
  keywords: ['step up sip', 'top up sip', 'sip increase', 'annual step up', 'sip badhao', 'har saal sip', 'badhti sip'],
  defaultPinned: false,
  isNew: true,
  ratesNeeded: false,
  tileBg: '#e8f3ee',
  tileFg: '#10b981',
  iconSVG: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19h5v-5h5v-5h6"/><path d="M17 5h4v4"/></svg>`,
  presets: [
    { label: '₹10k · +10%/yr · 10Y', values: { monthly: 10000, stepup: 10, rate: 12, years: 10 } },
    { label: '₹15k · +10%/yr · 15Y', values: { monthly: 15000, stepup: 10, rate: 12, years: 15 } },
    { label: '₹20k · +15%/yr · 15Y', values: { monthly: 20000, stepup: 15, rate: 13, years: 15 } }
  ],
  fields: [
    { key: 'monthly', label: 'Starting Monthly SIP (₹)', min: 500, max: 500000, step: 500, default: 10000 },
    { key: 'stepup', label: 'Annual Step-up (%)', min: 0, max: 50, step: 1, default: 10 },
    { key: 'rate', label: 'Expected Return (% p.a.)', min: 1, max: 35, step: 0.5, default: 12 },
    { key: 'years', label: 'Time Period (Years)', min: 1, max: 40, step: 1, default: 10 }
  ],
  calc(v) {
    const startMonthly = Math.max(0, Number(v.monthly) || 0);
    const stepup = Math.max(0, Number(v.stepup) || 0);
    const rate = Math.max(0, Number(v.rate) || 0);
    const years = Math.max(1, Number(v.years) || 1);

    const r = rate / 12 / 100;
    let curMonthly = startMonthly;
    let invested = 0;
    let maturity = 0;

    for (let y = 0; y < years; y++) {
      for (let m = 0; m < 12; m++) {
        invested += curMonthly;
        const remMonths = (years - y) * 12 - (m + 1);
        maturity += curMonthly * Math.pow(1 + r, remMonths);
      }
      curMonthly = curMonthly * (1 + stepup / 100);
    }
    const returns = Math.max(0, maturity - invested);

    const f = window.FHFormat;
    return {
      heroLabel: 'Step-up Maturity Value',
      heroValue: f.money(maturity),
      metrics: [
        { label: 'Total Invested', value: f.money(invested) },
        { label: 'Est. Returns', value: f.money(returns) }
      ],
      chartHTML: window.FHCharts.donutSVG([
        { label: 'Invested', value: invested, color: '#3b82f6' },
        { label: 'Returns', value: returns, color: '#10b981' }
      ]),
      copyText: [
        `HISU — Step-up SIP Calculator`,
        `Start SIP: ${f.money(startMonthly)}/mo | Step-up: ${stepup}%/yr | Return: ${rate}% | ${years} yrs`,
        `Total Invested: ${f.money(invested)}`,
        `Est. Returns: ${f.money(returns)}`,
        `Maturity Value: ${f.money(maturity)}`
      ].join('\n')
    };
  }
});