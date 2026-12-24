/* js/ui/ui-bank-rates.js — bank FD rate comparison (affiliate surface) */
window.FHUIBankRates = (() => {
  const BACK = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`;
  const TENURES = [['1y', '1 year'], ['2y', '2 years'], ['3y', '3 years'], ['5y', '5 years']];
  let sortBy = '3y';

  function data() {
    return window.FHBankRates || { banks: [], updatedOn: '', note: '' };
  }

  function render(container, opts) {
    const { onBack, onNotify } = opts || {};
    const d = data();
    const banks = (d.banks || []).slice().sort((a, b) => (b.rates[sortBy] || 0) - (a.rates[sortBy] || 0));
    const best = banks.length ? banks[0] : null;
    const today = new Date(d.updatedOn || Date.now());

    container.innerHTML = `
      <div class="calc-card">
        <div class="calc-header">
          <div class="calc-title-group">
            <button type="button" id="brBack" class="back-btn" aria-label="Back">${BACK}</button>
            <h2 class="calc-title">Bank FD rates</h2>
          </div>
        </div>

        <div class="br-head">
          <div class="br-updated">Updated ${d.updatedOn || 'recently'} · ${banks.length} banks</div>
          ${best ? `<div class="br-best">Best ${TENURES.find((t) => t[0] === sortBy)[1]}: <strong>${best.rates[sortBy]}%</strong> · ${best.name}</div>` : ''}
        </div>

        <div class="br-sort">
          ${TENURES.map(([k, label]) => `<button type="button" class="br-chip ${k === sortBy ? 'on' : ''}" data-sort="${k}">${label}</button>`).join('')}
        </div>

        <div class="br-list">
          ${banks.map((b) => `
            <div class="br-row">
              <div class="br-main">
                <div class="br-name">${b.name}</div>
                <div class="br-sub">${b.type || ''}${b.minDeposit ? ' · min ₹' + b.minDeposit.toLocaleString('en-IN') : ''}</div>
              </div>
              <div class="br-rate">${b.rates[sortBy] ? b.rates[sortBy] + '%' : '—'}</div>
              ${b.url ? `<button type="button" class="br-go" data-open="${b.id}">Open ›</button>` : '<span class="br-na">—</span>'}
            </div>
          `).join('') || '<div class="br-empty">Could not load rates. Check your connection and reopen the app.</div>'}
        </div>

        <div class="rate-note" style="margin-top:12px;">
          ${d.note || 'Rates are indicative — confirm with the bank before you open a deposit.'}
          ${banks.some((b) => b.url) ? ' Some links are partner links: HISU may earn a commission if you open an account through them. Ranking is not affected.' : ''}
        </div>
      </div>
    `;

    container.querySelector('#brBack').addEventListener('click', onBack);
    container.querySelectorAll('[data-sort]').forEach((b) => {
      b.addEventListener('click', () => { sortBy = b.dataset.sort; render(container, opts); });
    });
    container.querySelectorAll('[data-open]').forEach((b) => {
      b.addEventListener('click', () => {
        const bank = banks.find((x) => x.id === b.dataset.open);
        if (!bank || !bank.url) return;
        try {
          if (window.FHOffers && window.FHOffers.click) window.FHOffers.click(bank.id, 'bank-rates');
          if (window.FHDialog) window.FHDialog.openLink(bank.url); else window.open(bank.url, '_blank', 'noopener');
        } catch (e) {
          window.location.href = bank.url;
        }
      });
    });
  }

  return { render };
})();
