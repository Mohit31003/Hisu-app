/* js/ui-favourites.js */
window.FHUIFavourites = (() => {
  function render(container, { onOpenTool, onBack }) {
    const tools = (window.FHRegistry || []).filter((t) => window.FHStore.isFavourite(t.id));

    const body = tools.length ? `
      <div class="tools-grid">
        ${tools.map((t) => `
          <button type="button" class="tool-tile" data-tool="${t.id}" style="--tile-bg:${t.tileBg || '#e8f3ee'};--tile-fg:${t.tileFg || '#10b981'};">
            <div class="tool-tile-box">${t.iconSVG}</div>
            <span class="tool-tile-name">${t.shortLabel || t.name}</span>
          </button>
        `).join('')}
      </div>
    ` : `
      <div class="empty-state">
        <div class="empty-title">No favourites yet</div>
        <div class="empty-text">Open any tool and tap the star to save it here.</div>
      </div>
    `;

    container.innerHTML = `
      <div class="calc-card">
        <div class="calc-header">
          <div class="calc-title-group">
            <button type="button" id="favBackBtn" class="back-btn" aria-label="Back">
              <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>
            </button>
            <h2 class="calc-title">Favourites</h2>
          </div>
        </div>
        ${body}
      </div>
    `;

    const back = container.querySelector('#favBackBtn');
    if (back) back.addEventListener('click', onBack);

    container.querySelectorAll('[data-tool]').forEach((el) => {
      el.addEventListener('click', () => onOpenTool(el.dataset.tool));
    });
  }

  return { render };
})();
