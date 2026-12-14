/* js/ui-tools-sheet.js — All tools full-screen sheet */
window.FHUIToolsSheet = (() => {
  const CAT_COLOR = {
    Savings: ['#0f766e', '#e6f4f1'],
    Investment: ['#4f46e5', '#eef0fd'],
    Tax: ['#be123c', '#fdeef2'],
    Planning: ['#2563eb', '#eef3fa'],
    Salary: ['#7c3aed', '#f3f0fb'],
    Loan: ['#b45309', '#fdf3e6'],
    Retirement: ['#6d28d9', '#f0eefb']
  };

  const ORDER = ['Savings', 'Investment', 'Tax', 'Planning', 'Salary', 'Loan', 'Retirement'];

  let onPick = null;

  function tile(t) {
    const col = CAT_COLOR[t.category] || ['#0f766e', '#e6f4f1'];
    return `
      <button type="button" class="sheet-tile" data-open-tool="${t.id}" style="--box-color:${col[0]};--box-soft:${col[1]};">
        <span class="sheet-tile-box">${t.iconSVG}</span>
        <span class="sheet-tile-name">${t.shortLabel || t.name}</span>
      </button>
    `;
  }

  function paint(query) {
    const body = document.getElementById('sheetBody');
    if (!body) return;
    const tools = window.FHRegistry || [];
    const q = (query || '').trim().toLowerCase();

    let list = tools;
    if (q) {
      list = tools.filter((t) => {
        const hay = [t.name, t.shortLabel, t.category, (t.keywords || []).join(' ')].join(' ').toLowerCase();
        return hay.indexOf(q) >= 0;
      });
      body.innerHTML = list.length
        ? `<div class="sheet-section"><div class="sheet-cat">${list.length} result${list.length === 1 ? '' : 's'}</div><div class="sheet-grid">${list.map(tile).join('')}</div></div>`
        : `<div class="empty-state"><div class="empty-title">Nothing found</div><div class="empty-text">Try a shorter word.</div></div>`;
    } else {
      const cats = ORDER.filter((c) => tools.some((t) => t.category === c));
      body.innerHTML = cats.map((c) => `
        <div class="sheet-section">
          <div class="sheet-cat" style="color:${(CAT_COLOR[c] || ['#0f766e'])[0]}">${c}</div>
          <div class="sheet-grid">${tools.filter((t) => t.category === c).map(tile).join('')}</div>
        </div>
      `).join('');
    }

    body.querySelectorAll('[data-open-tool]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = el.dataset.openTool;
        close();
        if (onPick) onPick(id);
      });
    });
  }

  function open(pickFn) {
    onPick = pickFn || onPick;
    const sheet = document.getElementById('toolsSheet');
    const input = document.getElementById('sheetSearch');
    if (!sheet) return;
    sheet.classList.remove('hidden');
    if (input) { input.value = ''; }
    paint('');
  }

  function close() {
    const sheet = document.getElementById('toolsSheet');
    if (sheet) sheet.classList.add('hidden');
  }

  function init() {
    const sheet = document.getElementById('toolsSheet');
    const input = document.getElementById('sheetSearch');
    const closeBtn = document.getElementById('sheetClose');
    if (!sheet) return;

    if (closeBtn) closeBtn.addEventListener('click', close);
    sheet.addEventListener('click', (e) => { if (e.target === sheet) close(); });
    if (input) input.addEventListener('input', () => paint(input.value));
  }

  return { init, open, close };
})();
