/* js/calc/goal-planner.js */
window.FHRegisterTool({
  id: 'goal-planner',
  rank: 1,
  name: 'Goal Planner',
  shortLabel: 'Goal',
  planner: true,
  category: 'Planning',
  tag: 'Target SIP',
  subtitle: 'Monthly SIP needed for a target goal',
  keywords: ['goal', 'target', 'reverse sip', 'education', 'home', 'wedding', 'lakshya', 'kitna invest karun', 'ghar ke liye'],
  defaultPinned: false,
  isNew: true,
  ratesNeeded: false,
  tileBg: '#e8f3ee',
  tileFg: '#10b981',
  iconSVG: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="13" cy="13" r="9"/><circle cx="13" cy="13" r="4.5"/><circle cx="13" cy="13" r="1"/></svg>`,
  presets: [
    { label: '₹10L · 3Y', values: { target: 1000000, rate: 12, years: 3 } },
    { label: '₹25L · 5Y', values: { target: 2500000, rate: 12, years: 5 } },
    { label: '₹1Cr · 12Y', values: { target: 10000000, rate: 12, years: 12 } }
  ],
  fields: [
    { key: 'target', label: 'Target Goal Amount (₹)', min: 25000, max: 100000000, step: 25000, default: 2000000 },
    { key: 'rate', label: 'Expected Return (% p.a.)', min: 1, max: 30, step: 0.5, default: 12 },
    { key: 'years', label: 'Time Left (Years)', min: 1, max: 40, step: 1, default: 5 }
  ],
  calc(v) {
    const target = Math.max(0, Number(v.target) || 0);
    const rate = Math.max(0, Number(v.rate) || 0);
    const years = Math.max(1, Number(v.years) || 1);

    const n = years * 12;
    const r = rate / 12 / 100;
    const factor = r === 0 ? n : (((Math.pow(1 + r, n) - 1) / r) * (1 + r));
    const monthlySip = factor > 0 ? target / factor : 0;
    const totalInvested = monthlySip * n;
    const estWealthGain = Math.max(0, target - totalInvested);

    const f = window.FHFormat;
    return {
      heroLabel: 'Required Monthly SIP',
      heroValue: f.money(monthlySip),
      metrics: [
        { label: 'Total You Invest', value: f.money(totalInvested) },
        { label: 'Est. Investment Gain', value: f.money(estWealthGain) }
      ],
      chartHTML: window.FHCharts.donutSVG([
        { label: 'Your SIPs', value: totalInvested, color: '#3b82f6' },
        { label: 'Returns', value: estWealthGain, color: '#10b981' }
      ]),
      copyText: [
        `HISU — Goal Planner`,
        `Target: ${f.money(target)} in ${years} yrs @ ${rate}%`,
        `Required Monthly SIP: ${f.money(monthlySip)}`,
        `Total Invested: ${f.money(totalInvested)} | Est. Gain: ${f.money(estWealthGain)}`
      ].join('\n')
    };
  }
});