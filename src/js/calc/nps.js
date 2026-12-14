/* js/calc/nps.js */
window.FHRegisterTool({
  id: 'nps',
  rank: 1,
  name: 'NPS Calculator',
  shortLabel: 'NPS',
  category: 'Retirement',
  tag: 'Pension',
  subtitle: 'NPS corpus, lump sum & monthly pension',
  keywords: ['nps', 'pension', 'retirement', '80ccd', 'annuity', 'pension', 'retirement ka paisa'],
  defaultPinned: false,
  isNew: true,
  ratesNeeded: true,
  tileBg: '#efe9fa',
  tileFg: '#7c3aed',
  iconSVG: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="13" cy="8.5" r="4"/><path d="M5.5 21.5c0-3.8 3.4-6.5 7.5-6.5s7.5 2.7 7.5 6.5"/></svg>`,
  presets: [
    { label: '₹5k/m · 20Y', values: { monthly: 5000, rate: 10, years: 20, annuityPct: 40 } },
    { label: '₹10k/m · 25Y', values: { monthly: 10000, rate: 10.5, years: 25, annuityPct: 40 } },
    { label: '₹20k/m · 25Y', values: { monthly: 20000, rate: 10, years: 25, annuityPct: 50 } }
  ],
  fields: [
    { key: 'monthly', label: 'Monthly Contribution (₹)', min: 500, max: 300000, step: 500, default: 5000 },
    { key: 'rate', label: 'Expected Return (% p.a.)', min: 5, max: 18, step: 0.5, default: 10 },
    { key: 'years', label: 'Investment Years', min: 1, max: 45, step: 1, default: 20 },
    { key: 'annuityPct', label: 'Annuity Allocation (%)', min: 40, max: 100, step: 5, default: 40 }
  ],
  calc(v) {
    const monthly = Math.max(0, Number(v.monthly) || 0);
    const rate = Math.max(0, Number(v.rate) || 0);
    const years = Math.max(1, Number(v.years) || 1);
    const annuityPct = Math.min(100, Math.max(40, Number(v.annuityPct) || 40));

    const n = years * 12;
    const r = rate / 12 / 100;
    const invested = monthly * n;
    const corpus = r === 0 ? invested : monthly * (((Math.pow(1 + r, n) - 1) / r) * (1 + r));
    const annuityCorpus = (corpus * annuityPct) / 100;
    const lumpsum = Math.max(0, corpus - annuityCorpus);
    const estMonthlyPension = (annuityCorpus * 0.06) / 12;

    const f = window.FHFormat;
    return {
      heroLabel: 'Total NPS Corpus',
      heroValue: f.money(corpus),
      metrics: [
        { label: 'Lump Sum / Annuity', value: `${f.money(lumpsum)} / ${f.money(annuityCorpus)}` },
        { label: 'Est. Pension (~6%)', value: `${f.money(estMonthlyPension)}/mo` }
      ],
      chartHTML: window.FHCharts.donutSVG([
        { label: 'Invested', value: invested, color: '#7c3aed' },
        { label: 'Growth', value: Math.max(0, corpus - invested), color: '#10b981' }
      ]),
      copyText: [
        `HISU — NPS Calculator`,
        `Monthly: ${f.money(monthly)} | Return: ${rate}% | Years: ${years}`,
        `Total Corpus: ${f.money(corpus)}`,
        `Lump Sum: ${f.money(lumpsum)} | Annuity (${annuityPct}%): ${f.money(annuityCorpus)}`,
        `Est. Monthly Pension (@6%): ${f.money(estMonthlyPension)}`
      ].join('\n')
    };
  }
});