/* js/ui-about.js */
window.FHUIAbout = (() => {
  const BACK = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`;

  function render(container, { onBack }) {
    container.innerHTML = `
      <div class="calc-card">
        <div class="calc-header">
          <div class="calc-title-group">
            <button type="button" id="aboutBack" class="back-btn" aria-label="Back">${BACK}</button>
            <h2 class="calc-title">About HISU</h2>
          </div>
        </div>

        <div class="about-text">
          <p><strong>HISU</strong> gives you ${window.FHAppInfo ? window.FHAppInfo.tools : ''} finance calculators and ${window.FHAppInfo ? window.FHAppInfo.articles : ''} Learn articles for India — savings, investments, loans, salary, tax, retirement and planning. Everything runs on your phone.</p>

          <h3 class="about-h">Privacy policy</h3>
          <p>HISU does not collect, transmit or sell your data. There is no account and no login.</p>
          <p>Everything you type stays in your phone: favourites, saved plans, your income and expense numbers, and the theme setting. You can erase all of it from Settings → Clear saved data.</p>
          <p>The only network request the app makes is to download the latest government rates file. It sends no personal data and no identifiers.</p>

          <h3 class="about-h">How HISU makes money</h3>
          <p>HISU is free and has no ads. Some links to banks, card issuers or insurance partners are affiliate links: if you open a product through them, the partner may pay HISU a commission.</p>
          <p>Three rules we hold to: commission never changes our ranking, the non-partner option is always shown, and you can switch partner offers off in Settings. No personal data is ever sent — only which screen the link came from.</p>

          <h3 class="about-h">Disclaimer</h3>
          <p>Results are estimates for planning only. They are not financial, tax or investment advice, and they are not a recommendation to buy or sell any product.</p>
          <p>Tax rules, interest rates and scheme limits change. Confirm current figures with the Income Tax Department, your bank or the post office before you act on any number.</p>

          <h3 class="about-h">Data sources</h3>
          <p>Rates for PPF, SSY, SCSS, NSC, KVP and Post Office MIS come from government notifications, refreshed through our rates file. Tax slabs are updated after each Budget.</p>

          <h3 class="about-h">Support</h3>
          <p>Questions, bugs or a tool you want added: write to <strong>support@hisu.app</strong>.</p>

          <h3 class="about-h">Version</h3>
          <p>${window.FHAppInfo ? window.FHAppInfo.line() : 'HISU 1.0'}</p>
          <p>Made in India.</p>
        </div>
      </div>
    `;
    container.querySelector('#aboutBack').addEventListener('click', onBack);
  }

  return { render };
})();
