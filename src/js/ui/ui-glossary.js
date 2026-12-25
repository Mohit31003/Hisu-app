/* js/ui-glossary.js — Shabd Kosh: search, A-Z filter, letter-wise list */
window.FHUIGlossary = (() => {
  const BACK = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function render(container, opts) {
    const { onBack } = opts || {};
    const terms = (window.FHGlossary || []).slice().sort((a, b) => a.term.localeCompare(b.term));

    let query = '';
    let letter = 'All';

    container.innerHTML = `
      <div class="sk-wrap">
        <div class="sk-head">
          <button type="button" id="glossBack" class="sk-back" aria-label="Back">${BACK}</button>
          <div class="sk-head-main">
            <h1 class="sk-title">Shabd Kosh</h1>
            <p class="sk-sub">${terms.length} shabd · paisa wali bhasha, aasan matlab</p>
          </div>
          <span class="sk-head-ic">📖</span>
        </div>

        <div class="sk-search">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          <input id="glossSearch" type="search" placeholder="Shabd ya matlab search karo" autocomplete="off" />
        </div>

        <div class="sk-letters" id="glossLetters"></div>
        <div id="glossList" class="sk-list"></div>
      </div>
    `;

    const listEl = container.querySelector('#glossList');
    const lettersEl = container.querySelector('#glossLetters');

    const letters = ['All'];
    terms.forEach((t) => {
      const L = (t.term || '').trim().charAt(0).toUpperCase();
      if (L && letters.indexOf(L) === -1) letters.push(L);
    });

    function paintLetters() {
      lettersEl.innerHTML = letters.map((L) =>
        `<button type="button" class="sk-letter ${L === letter ? 'on' : ''}" data-l="${esc(L)}">${esc(L === 'All' ? 'Sab' : L)}</button>`
      ).join('');
      lettersEl.querySelectorAll('[data-l]').forEach((b) => {
        b.addEventListener('click', () => { letter = b.dataset.l; paintLetters(); paint(); });
      });
    }

    function paint() {
      const q = query.trim().toLowerCase();
      const items = terms.filter((t) => {
        if (letter !== 'All' && (t.term || '').trim().charAt(0).toUpperCase() !== letter) return false;
        if (!q) return true;
        return (t.term || '').toLowerCase().includes(q) || (t.text || '').toLowerCase().includes(q);
      });

      if (!items.length) {
        listEl.innerHTML = `<div class="empty-state"><div class="empty-title">Koi shabd nahi mila</div><div class="empty-text">Chhota word try karo.</div></div>`;
        return;
      }

      // letter-wise group
      let out = '';
      let cur = '';
      items.forEach((t) => {
        const L = (t.term || '').trim().charAt(0).toUpperCase() || '#';
        if (L !== cur) {
          cur = L;
          out += `<div class="sk-group">${esc(L)}</div>`;
        }
        out += `<div class="sk-row">
          <div class="sk-term">${esc(t.term)}</div>
          <div class="sk-text">${esc(t.text)}</div>
        </div>`;
      });
      listEl.innerHTML = out;
    }

    paintLetters();
    paint();

    container.querySelector('#glossSearch').addEventListener('input', (e) => { query = e.target.value; paint(); });
    container.querySelector('#glossBack').addEventListener('click', onBack);
  }

  return { render };
})();
