/* js/ui-about.js */
window.FHUIAbout = (() => {
  const BACK = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`;

  function render(container, { onBack }) {
    const tools = window.FHAppInfo ? window.FHAppInfo.tools : '';
    const articles = window.FHAppInfo ? window.FHAppInfo.articles : '';

    container.innerHTML = `
      <div class="calc-card">
        <div class="calc-header">
          <div class="calc-title-group">
            <button type="button" id="aboutBack" class="back-btn" aria-label="Back">${BACK}</button>
            <h2 class="calc-title">Privacy &amp; Disclaimer</h2>
          </div>
        </div>

        <div class="about-text">
          <p><strong>HISU</strong> is a personal finance app for India: ${tools} calculators, ${articles} Learn articles, bank and card rate lists, news, and tools for savings, investments, loans, salary, tax and retirement.</p>

          <h3 class="about-h">What stays on your phone</h3>
          <p>Everything you enter stays in this device. There is no account, no sign-in and no user profile on any server.</p>
          <p>This includes your income and expense numbers, holdings, goals, loans, bills, saved plans, favourites, quiz answers, theme and notification setting. Nothing here is uploaded anywhere.</p>
          <p>You can erase all of it at any time from Settings → Clear all saved data. Deleting the app also removes it.</p>

          <h3 class="about-h">What leaves your phone</h3>
          <p>The app downloads its own content files — articles, quizzes, glossary, learning paths, notices, bank and card rates, news and partner offers — from the HISU website. These are plain downloads: the request carries no name, no phone number, no email and no account id.</p>
          <p>No tracking identifiers are used, and your financial numbers are never part of any request.</p>

          <h3 class="about-h">Reminders</h3>
          <p>Bill, EMI and maturity reminders are scheduled on your phone itself. The reminder text is created on the device and is not sent to any server.</p>

          <h3 class="about-h">Partner links</h3>
          <p>Some bank, card and insurance links in the app are partner links. If you open a product through one of them and it is issued, the partner may pay HISU a commission. This does not change what you pay.</p>
          <p>Commission never affects ranking: lists are sorted by rate or score, the app shows which links are partner links, and the details of every product come from public information, not from the partner.</p>

          <h3 class="about-h">Your data, your control</h3>
          <p>You can export your own data as CSV or share a result image from any calculator or from Compare. Exports are created on the device and saved where you choose.</p>

          <h3 class="about-h">Disclaimer</h3>
          <p>All results are estimates for planning. They are not financial, tax, legal or investment advice, and they are not a recommendation to buy or sell any product.</p>
          <p>Interest rates, tax rules and scheme limits change. Confirm current figures with the Income Tax Department, RBI, your bank, the post office or the product issuer before you act on any number.</p>
          <p>HISU is not responsible for decisions taken on the basis of these estimates. For anything serious or personal, speak to a qualified professional.</p>

          <h3 class="about-h">Data sources</h3>
          <p>Small savings rates (PPF, SSY, SCSS, NSC, KVP, Post Office MIS) come from government notifications. Tax slabs are updated after each Budget. Bank, card and insurance details are compiled from public information and refreshed from time to time.</p>
          <p>News items link to their original publisher. HISU does not claim ownership of that content.</p>

          <h3 class="about-h">Support</h3>
          <p>Questions, bugs or a tool you want added: write to <strong>mohita199728@gmail.com</strong>.</p>

          <div class="about-foot">HISU by Fixbit Studio</div>
        </div>
      </div>
    `;
    container.querySelector('#aboutBack').addEventListener('click', onBack);
  }

  return { render };
})();
