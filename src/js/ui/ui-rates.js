/* js/ui/ui-rates.js — generic rate/offer list screen (cards, loans, savings, insurance) */
window.FHUIRates = (() => {
  const BACK = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`;

  function data(setId) {
    const sets = window.FHRateSets || {};
    return sets[setId] || { title: setId, items: [], note: '' };
  }

  function render(container, opts) {
    const { setId, onBack } = opts || {};
    const d = data(setId);
    const asc = d.sortDir === 'asc';
    const items = (d.items || []).slice().sort((a, b) => {
      const x = Number(a.score) || 0;
      const y = Number(b.score) || 0;
      return asc ? x - y : y - x;
    });

    container.innerHTML = `
      <div class="calc-card">
        <div class="calc-header">
          <div class="calc-title-group">
            <button type="button" id="rtBack" class="back-btn" aria-label="Back">${BACK}</button>
            <h2 class="calc-title">${d.title || 'Rates'}</h2>
          </div>
        </div>

        <div class="br-head">
          <div class="br-updated">Updated ${d.updatedOn || 'recently'} · ${items.length} options</div>
          ${items.length ? `<div class="br-best">Top pick: <strong>${items[0].highlight || ''}</strong> · ${items[0].name}</div>` : ''}
        </div>

        <div class="br-list">
          ${items.map((it) => `
            <div class="rt-row">
              <div class="rt-top">
                <div class="br-main">
                  <div class="br-name">${it.name}</div>
                  <div class="br-sub">${it.sub || ''}</div>
                </div>
                <div class="br-rate">${it.highlight || ''}</div>
              </div>
              ${(it.details || []).length ? `
                <div class="rt-details">
                  ${it.details.map((x) => `<span class="rt-chip">${x.label}: <strong>${x.value}</strong></span>`).join('')}
                </div>` : ''}
              ${it.url ? `<button type="button" class="br-go rt-go" data-open="${it.id}">${d.ctaLabel || 'Open'} ›</button>` : ''}
            </div>
          `).join('') || '<div class="br-empty">Could not load data. Check your connection and reopen the app.</div>'}
        </div>

        <div class="rate-note" style="margin-top:12px;">
          ${d.note || 'Numbers are indicative — confirm with the provider before you apply.'}
          ${items.some((x) => x.url) ? ' Some links are partner links: HISU may earn a commission if you open an account through them. Ranking is not affected.' : ''}
        </div>
      </div>
    `;

    container.querySelector('#rtBack').addEventListener('click', onBack);
    container.querySelectorAll('[data-open]').forEach((b) => {
      b.addEventListener('click', () => {
        const it = items.find((x) => x.id === b.dataset.open);
        if (!it || !it.url) return;
        try {
          if (window.FHOffers && window.FHOffers.click) window.FHOffers.click(it.id, 'rates:' + setId);
          if (window.FHDialog) window.FHDialog.openLink(it.url); else window.open(it.url, '_blank', 'noopener');
        } catch (e) {
          window.location.href = it.url;
        }
      });
    });
  }

  return { render };
})();
