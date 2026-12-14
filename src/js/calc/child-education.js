/* js/calc/child-education.js */
window.FHRegisterTool({
  id: 'child-education',
  name: 'Child Education Planner',
  shortLabel: 'Education',
  planner: true,
  category: 'Planning',
  rank: 5,
  tag: 'Goal',
  subtitle: 'Monthly investment needed for your child’s education',
  keywords: ['child education', 'education plan', 'padhai ka kharcha', 'college fee', 'goal', 'beti beta padhai'],
  isNew: true,
  tileBg: '#efe9fa',
  tileFg: '#7c3aed',
  iconSVG: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9l11-5 11 5-11 5-11-5z"/><path d="M7 12v6c0 1.7 2.7 3 6 3s6-1.3 6-3v-6"/></svg>`,
  presets: [
    { label: '₹10L · 15Y', values: { cost: 1000000, years: 15, inflation: 8, ret: 12 } },
    { label: '₹25L · 10Y', values: { cost: 2500000, years: 10, inflation: 8, ret: 12 } },
    { label: '₹5L · 8Y', values: { cost: 500000, years: 8, inflation: 8, ret: 11 } }
  ],
  fields: [
    { key: 'cost', label: "Today's Cost of Education (₹)", min: 100000, max: 20000000, step: 100000, default: 1000000 },
    { key: 'years', label: 'Years Until Admission', min: 1, max: 25, step: 1, default: 15 },
    { key: 'inflation', label: 'Education Inflation (% p.a.)', min: 4, max: 15, step: 0.5, default: 8 },
    { key: 'ret', label: 'Expected Return on Investment (%)', min: 4, max: 20, step: 0.5, default: 12 }
  ],
  calc(v) {
    const f = window.FHFormat;
    const cost = Math.max(0, Number(v.cost) || 0);
    const years = Math.max(1, Number(v.years) || 1);
    const inflation = Math.max(0, Number(v.inflation) || 0);
    const ret = Math.max(0, Number(v.ret) || 0);

    const futureCost = cost * Math.pow(1 + inflation / 100, years);
    const i = ret / 1200;
    const n = years * 12;
    const sip = i === 0 ? futureCost / n : futureCost * i / ((Math.pow(1 + i, n) - 1) * (1 + i));
    const invested = sip * n;

    return {
      heroLabel: 'Monthly SIP Needed',
      heroValue: f.money(sip),
      metrics: [
        { label: `Cost after ${years} years`, value: f.money(futureCost) },
        { label: 'Total you invest', value: f.money(invested) },
        { label: 'Gain from returns', value: f.money(Math.max(0, futureCost - invested)) },
        { label: 'Return assumed', value: `${ret}%` }
      ],
      chartHTML: window.FHCharts.donutSVG([
        { label: 'Your investment', value: invested, color: '#7c3aed' },
        { label: 'Returns', value: Math.max(0, futureCost - invested), color: '#10b981' }
      ]),
      copyText: [
        'HISU — Child Education Planner',
        `Today's cost: ${f.money(cost)} | Inflation: ${inflation}% | ${years} yrs`,
        `Future cost: ${f.money(futureCost)}`,
        `Monthly SIP needed: ${f.money(sip)}`,
        `Total invested: ${f.money(invested)}`
      ].join('\n')
    };
  }
});
