/* js/ui/ui-gov-rates.js — Government scheme rates (Learn tab) */
window.FHUIGovRates = (() => {
  const BACK = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`;
  const money = (v) => (window.FHFormat ? window.FHFormat.money(v) : 'Rs ' + Math.round(v || 0).toLocaleString('en-IN'));

  const META = [
    { key: 'ppf', name: 'PPF', sub: '15 years · 80C', limit: 'limit' },
    { key: 'ssy', name: 'Sukanya Samriddhi', sub: 'Deposit 15 yr · matures 21 yr', limit: 'limit' },
    { key: 'scss', name: 'Senior Citizen Savings', sub: '5 years · quarterly payout', limit: 'limit' },
    { key: 'nsc', name: 'NSC', sub: '5 years', limit: null },
    { key: 'kvp', name: 'KVP', sub: '115 months', limit: null },
    { key: 'mis', name: 'Post Office MIS', sub: '5 years · monthly payout', limit: 'singleLimit' }
  ];

  function render(container, opts) {
    const o = opts || {};
    const d = window.FHGovRates || window.FHRates || { savings: {} };
    const s = d.savings || {};

    container.innerHTML = `
      <div class="calc-card">
        <div class="calc-header">
          <div class="calc-title-group">
            <button type="button" id="grBack" class="back-btn" aria-label="Back">${BACK}</button>
            <h2 class="calc-title">Govt rates</h2>
          </div>
        </div>
        <div class="rate-note" style="margin-bottom:10px;">
          Small savings rates set by the government${d.updatedOn ? ' · ' + d.updatedOn : ''}
        </div>

        ${META.map((m) => {
          const r = s[m.key] || {};
          if (!r.rate) return '';
          return `<div class="gr-row">
            <div class="gr-main">
              <div class="gr-name">${m.name}</div>
              <div class="gr-sub">${m.sub}${m.limit && r[m.limit] ? ' · max ' + money(r[m.limit]) : ''}</div>
            </div>
            <div class="gr-rate">${r.rate}%</div>
          </div>`;
        }).join('')}

        <div class="rate-note" style="margin-top:12px;">Confirm with your bank or post office before investing.</div>
      </div>`;

    const b = container.querySelector('#grBack');
    if (b && o.onBack) b.addEventListener('click', o.onBack);
  }

  return { render };
})();
