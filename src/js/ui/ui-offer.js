/* js/ui/ui-offer.js — affiliate block / line / cta with disclosure */
window.FHUIOffer = (() => {
  const money = (v) => window.FHFormat.money(v);

  function open(url, id, surface) {
    window.FHOffers.click(id, surface);
    try {
      window.open(url, '_blank', 'noopener');
    } catch (e) {
      window.location.href = url;
    }
  }

  // format: 'block' | 'line' | 'cta'
  function html(offer, surface, format) {
    const disc = window.FHOffers.disclosure();
    const f = format || offer.format || 'block';

    if (f === 'line') {
      return `
        <button type="button" class="offer-line" data-offer="${offer.id}" data-surface="${surface}">
          <span class="offer-line-main">
            <span class="offer-line-title">${offer.title}</span>
            ${offer.sub ? `<span class="offer-line-sub">${offer.sub}</span>` : ''}
          </span>
          <span class="offer-line-arrow">›</span>
        </button>
        <div class="offer-disc">${disc}</div>
      `;
    }

    if (f === 'cta') {
      return `
        <button type="button" class="offer-cta" data-offer="${offer.id}" data-surface="${surface}">
          ${offer.title} ›
        </button>
      `;
    }

    return `
      <div class="offer-block">
        <div class="offer-top">
          <span class="offer-badge">Partner offer</span>
          <button type="button" class="offer-close" aria-label="Dismiss offer" data-offer-x="${offer.id}" aria-label="Dismiss">✕</button>
        </div>
        <button type="button" class="offer-main" data-offer="${offer.id}" data-surface="${surface}">
          <span class="offer-title">${offer.title}</span>
          ${offer.sub ? `<span class="offer-sub">${offer.sub}</span>` : ''}
          <span class="offer-go">Open ›</span>
        </button>
        <div class="offer-disc">${disc}</div>
      </div>
    `;
  }

  // container me render + wire
  function mount(container, surface, format) {
    if (!container) return;
    const list = window.FHOffers.forSurface(surface);
    if (!list.length) { container.innerHTML = ''; return; }

    const offer = list[0];
    container.innerHTML = html(offer, surface, format);
    window.FHOffers.markShown(surface);

    container.querySelectorAll('[data-offer]').forEach((el) => {
      el.addEventListener('click', () => open(offer.url, offer.id, surface));
    });
    const x = container.querySelector('[data-offer-x]');
    if (x) x.addEventListener('click', (e) => {
      e.stopPropagation();
      window.FHOffers.dismiss(offer.id);
      container.innerHTML = '';
    });
  }

  return { mount, html };
})();
