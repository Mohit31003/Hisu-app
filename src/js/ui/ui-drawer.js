/* js/ui-drawer.js */
window.FHUIDrawer = (() => {
  const CATEGORY_ORDER = ['Savings', 'Investment', 'Tax', 'Planning', 'Salary', 'Loan', 'Retirement'];

  function render(container, opts) {
    const { onOpenTool, onOpenFavourites, onOpenTab, onOpenPage, onNotify, onClose } = opts;
    const tools = window.FHRegistry || [];
    const favCount = window.FHStore.favourites().length;
    const theme = document.documentElement.getAttribute('data-theme') || 'light';


    container.innerHTML = `

      <div class="drawer-block">
        <div class="drawer-block-title">Settings</div>
        <button type="button" class="drawer-row" id="drawerTheme">
          <span class="drawer-row-label">Dark mode</span>
          <span class="drawer-row-value">${theme === 'dark' ? 'On' : 'Off'}</span>
        </button>
        <button type="button" class="drawer-row" data-page="settings">
          <span class="drawer-row-label">All settings</span>
          <span class="drawer-row-value">›</span>
        </button>
      </div>

      <div class="drawer-block">
        <div class="drawer-block-title">About</div>
        <button type="button" class="drawer-row" data-page="onboarding">
          <span class="drawer-row-label">View intro again</span>
          <span class="drawer-row-value">›</span>
        </button>
        <button type="button" class="drawer-row" data-page="about">
          <span class="drawer-row-label">Privacy &amp; Disclaimer</span>
          <span class="drawer-row-value">›</span>
        </button>
        <button type="button" class="drawer-row" id="drawerShare">
          <span class="drawer-row-label">Share app</span>
          <span class="drawer-row-value">›</span>
        </button>
        <div class="drawer-version">${window.FHAppInfo ? window.FHAppInfo.line().replace(/ · [0-9]{2} [A-Za-z]{3} [0-9]{4}$/, '') : 'HISU'}</div>
      </div>
    `;

    container.querySelectorAll('[data-tool]').forEach((el) => {
      el.addEventListener('click', () => { onOpenTool(el.dataset.tool); if (onClose) onClose(); });
    });


    container.querySelectorAll('[data-page]').forEach((el) => {
      el.addEventListener('click', () => {
        if (onClose) onClose();
        if (onOpenPage) onOpenPage(el.dataset.page);
      });
    });

    container.querySelectorAll('[data-tab]').forEach((el) => {
      el.addEventListener('click', () => {
        if (onClose) onClose();
        if (onOpenTab) onOpenTab(el.dataset.tab);
      });
    });


    const themeBtn = container.querySelector('#drawerTheme');
    if (themeBtn) themeBtn.addEventListener('click', () => {
      const now = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      window.FHStore.setTheme(now);
      window.FHStore.applyTheme(now);
      themeBtn.querySelector('.drawer-row-value').textContent = now === 'dark' ? 'On' : 'Off';
      if (onNotify) onNotify(now === 'dark' ? 'Dark mode on' : 'Light mode on');
    });

    const shareBtn = container.querySelector('#drawerShare');
    if (shareBtn) shareBtn.addEventListener('click', async () => {
      const text = 'HISU — 39 offline finance calculators for India.';
      try {
        if (navigator.share) await navigator.share({ title: 'HISU', text });
        else if (onNotify) onNotify('Sharing not supported here');
      } catch (e) {}
    });
  }

  return { render };
})();
