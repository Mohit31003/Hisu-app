/* js/ui-glossary.js */
window.FHUIGlossary = (() => {
  const BACK = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`;

  function render(container, { onBack }) {
    const terms = window.FHGlossary || [];

    container.innerHTML = `
      <div class="calc-card">
        <div class="calc-header">
          <div class="calc-title-group">
            <button type="button" id="glossBack" class="back-btn" aria-label="Back">${BACK}</button>
            <h2 class="calc-title">Glossary</h2>
          </div>
        </div>
        <input id="glossSearch" class="search-input" type="search" placeholder="Search a term" autocomplete="off" style="width:100%;margin-bottom:10px;" />
        <div id="glossList" class="gloss-list"></div>
      </div>
    `;

    const listEl = container.querySelector('#glossList');

    function paint(q) {
      const query = (q || '').trim().toLowerCase();
      const items = terms.filter((t) => !query ||
        t.term.toLowerCase().includes(query) || t.text.toLowerCase().includes(query));
      listEl.innerHTML = items.length ? items.map((t) => `
        <div class="gloss-row">
          <div class="gloss-term">${t.term}</div>
          <div class="gloss-text">${t.text}</div>
        </div>
      `).join('') : `<div class="empty-state"><div class="empty-title">No term found</div><div class="empty-text">Try a shorter word.</div></div>`;
    }

    paint('');
    container.querySelector('#glossSearch').addEventListener('input', (e) => paint(e.target.value));
    container.querySelector('#glossBack').addEventListener('click', onBack);
  }

  return { render };
})();
