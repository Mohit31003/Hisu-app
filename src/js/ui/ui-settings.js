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

        <button type="button" class="drawer-row" id="setTestNotify" style="margin-top:8px;">
          <span class="drawer-row-label">Send test notification</span>
          <span class="drawer-row-value">›</span>
        </button>
        <button type="button" class="drawer-row" id="setClear" style="margin-top:8px;">
          <span class="drawer-row-label">Clear all saved data</span>
          <span class="drawer-row-value">›</span>
        </button>

        <div class="rate-note" style="margin-top:12px;">${window.FHAppInfo ? window.FHAppInfo.line() : 'Version 1.0'}</div>
      </div>
    `;

    container.querySelector('#setBack').addEventListener('click', onBack);

    const testBtn = container.querySelector('#setTestNotify');
    if (testBtn) testBtn.addEventListener('click', async () => {
      if (!window.FHNotify) return;
      const r = await window.FHNotify.test();
      if (onNotify) {
        if (r && r.ok) onNotify('Test notification in 5 seconds');
        else if (r && r.reason === 'permission') onNotify('Allow notifications first');
        else if (r && r.reason === 'not-native') onNotify('Works in the phone app only');
        else onNotify('Could not send test');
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

    container.querySelector('#setClear').addEventListener('click', () => {
      const ok = window.confirm('This will delete your instruments, plans, numbers and favourites from this phone. Continue?');
      if (!ok) return;
      window.FHStore.clearAll();
      if (onNotify) onNotify('All saved data cleared');
    });
  }

  return { render };
})();
