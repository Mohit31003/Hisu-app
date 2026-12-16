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
        <button type="button" class="drawer-row" data-page="settings">
          <span class="drawer-row-label">All settings</span>
          <span class="drawer-row-value">›</span>
        </button>
      </div>

      <div class="drawer-block">
        <div class="drawer-block-title">About</div>
        <button type="button" class="drawer-row" data-page="about">
          <span class="drawer-row-label">Privacy &amp; Disclaimer</span>
          <span class="drawer-row-value">›</span>
        </button>
        <button type="button" class="drawer-row" id="drawerShare">
          <span class="drawer-row-label">Share app</span>
          <span class="drawer-row-value">›</span>
        </button>
        <div class="drawer-version">HISU by Fixbit Studio</div>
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



    const shareBtn = container.querySelector('#drawerShare');
    if (shareBtn) shareBtn.addEventListener('click', async () => {
      const text = 'HISU — Paisa ka Pooraa Hisaab. Free, offline, no ads.\nhttps://mohit31003.github.io/Hisu-app/src/index.html';
      const r = window.FHSaveFile ? await window.FHSaveFile.shareText(text, 'HISU') : { ok: false };
      if (onNotify) {
        if (r && r.ok) onNotify(r.where === 'clipboard' ? 'Link copied — paste it to share' : 'Share ready');
        else if (r && r.cancelled) { /* user ne band kiya */ }
        else onNotify('Could not share');
      }
    });
  }

  return { render };
})();
