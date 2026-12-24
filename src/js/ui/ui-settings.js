/* js/ui-settings.js */
window.FHUISettings = (() => {
  const BACK = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`;

  function render(container, { onBack, onNotify, onOpenPage }) {
    const theme = document.documentElement.getAttribute('data-theme') || 'light';

    container.innerHTML = `
      <div class="calc-card">
        <div class="calc-header">
          <div class="calc-title-group">
            <button type="button" id="setBack" class="back-btn" aria-label="Back">${BACK}</button>
            <h2 class="calc-title">Settings</h2>
          </div>
        </div>

        <button type="button" class="drawer-row" id="setTheme">
          <span class="drawer-row-label">Dark mode</span>
          <span class="drawer-row-value">${theme === 'dark' ? 'On' : 'Off'}</span>
        </button>

        <button type="button" class="drawer-row" id="setExport" style="margin-top:8px;">
          <span class="drawer-row-label">Backup - export data</span>
          <span class="drawer-row-value">JSON ›</span>
        </button>

        <button type="button" class="drawer-row" id="setImport" style="margin-top:8px;">
          <span class="drawer-row-label">Restore - import backup</span>
          <span class="drawer-row-value">choose file ›</span>
        </button>
        <input id="setImportFile" type="file" accept="application/json,.json" style="display:none;" />

        <button type="button" class="drawer-row" id="setClear" style="margin-top:8px;">
          <span class="drawer-row-label">Clear all saved data</span>
          <span class="drawer-row-value">›</span>
        </button>

        <button type="button" class="drawer-row" id="setDiag" style="margin-top:8px;">
          <span class="drawer-row-label">Diagnostics</span>
          <span class="drawer-row-value">last errors ›</span>
        </button>

        <div class="rate-note" style="margin-top:12px;">${window.FHAppInfo ? window.FHAppInfo.line() + ' · build ' + window.FHAppInfo.build : 'Version 1.0'}</div>
      </div>
    `;

    container.querySelector('#setBack').addEventListener('click', onBack);

    const diagBtn = container.querySelector('#setDiag');
    if (diagBtn) diagBtn.addEventListener('click', async () => {
      let list = [];
      try { list = JSON.parse(localStorage.getItem('fh_errors') || '[]'); } catch (e) {}
      const text = list.length ? list.join('\n\n') : 'No errors recorded';
      if (window.FHDialog && window.FHDialog.prompt) {
        await window.FHDialog.prompt('Last errors (copy this):\n' + text, text);
      } else if (onNotify) {
        onNotify(text.slice(0, 80));
      }
    });


    const t = container.querySelector('#setTheme');
    t.addEventListener('click', () => {
      const now = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      window.FHStore.setTheme(now);
      window.FHStore.applyTheme(now);
      t.querySelector('.drawer-row-value').textContent = now === 'dark' ? 'On' : 'Off';
      if (onNotify) onNotify(now === 'dark' ? 'Dark mode on' : 'Light mode on');
    });

    const expBtn = container.querySelector('#setExport');
    if (expBtn) expBtn.addEventListener('click', async () => {
      try {
        const json = window.FHStore.exportAll();
        const blob = new Blob([json], { type: 'application/json' });
        const name = 'hisu-backup-' + new Date().toISOString().slice(0, 10) + '.json';
        if (window.FHSaveFile) {
          const r = await window.FHSaveFile.save(name, blob);
          if (onNotify) onNotify(r && r.ok ? 'Backup ready' : 'Backup could not be saved');
        } else {
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob); a.download = name; a.click();
          URL.revokeObjectURL(a.href);
          if (onNotify) onNotify('Backup downloaded');
        }
      } catch (e) { if (onNotify) onNotify('Export not supported here'); }
    });

    const impBtn = container.querySelector('#setImport');
    const impFile = container.querySelector('#setImportFile');
    if (impBtn && impFile) {
      impBtn.addEventListener('click', () => impFile.click());
      impFile.addEventListener('change', () => {
        const f = impFile.files && impFile.files[0];
        if (!f) return;
        const r = new FileReader();
        r.onload = () => {
          const ok = window.FHStore.importAll(String(r.result));
          if (onNotify) onNotify(ok && ok.ok !== false ? 'Backup restored' : 'Could not read that file');
          if (ok && ok.ok !== false) window.dispatchEvent(new Event('hisu:reload'));
        };
        r.readAsText(f);
      });
    }

    container.querySelector('#setClear').addEventListener('click', () => {
      const ok = window.confirm('This will delete your instruments, plans, numbers and favourites from this phone. Continue?');
      if (!ok) return;
      window.FHStore.clearAll();
      if (onNotify) onNotify('All saved data cleared');
    });
  }

  return { render };
})();
