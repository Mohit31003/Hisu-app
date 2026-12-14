/* js/ui-reminders.js */
window.FHUIReminders = (() => {
  const BACK = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`;

  const ICON = {
    maturity: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    deposit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 4v12"/><path d="m7 11 5 5 5-5"/><path d="M5 20h14"/></svg>',
    emi: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18"/></svg>',
    goal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/></svg>',
    tax: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 11h18"/></svg>'
  };

  function fmtDate(d) {
    try { return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }); }
    catch (e) { return String(d); }
  }

  function groupLabel(days) {
    if (days <= 7) return 'This week';
    if (days <= 30) return 'This month';
    return 'Later';
  }

  function render(container, opts) {
    const { onBack } = opts;
    const list = window.FHReminders.build();

    const groups = {};
    list.forEach((i) => {
      const g = groupLabel(i.days);
      (groups[g] = groups[g] || []).push(i);
    });

    const order = ['This week', 'This month', 'Later'];

    container.innerHTML = `
      <div class="calc-card">
        <div class="calc-header">
          <div class="calc-title-group">
            <button type="button" id="remBack" class="back-btn" aria-label="Back">${BACK}</button>
            <h2 class="calc-title">Reminders</h2>
          </div>
        </div>

        ${list.length ? order.filter((g) => groups[g]).map((g) => `
          <div class="section-label" style="margin-top:12px;">${g}</div>
          ${groups[g].map((i) => `
            <div class="rem-row">
              <span class="rem-icon">${ICON[i.kind] || ICON.goal}</span>
              <span class="rem-main">
                <span class="rem-title">${i.title}</span>
                <span class="rem-sub">${i.sub} · ${fmtDate(i.date)}</span>
              </span>
              <span class="rem-days ${i.days <= 7 ? 'soon' : ''}">${i.days === 0 ? 'today' : i.days + 'd'}</span>
            </div>
          `).join('')}
        `).join('') : `
          <div class="empty-state">
            <div class="empty-title">Nothing upcoming</div>
            <div class="empty-text">Add a holding, a loan or a goal and the dates will show up here.</div>
          </div>
        `}

        <div class="rate-note">Dates come from your holdings, loans, goals and the tax calendar. These are in-app reminders — the app has to be opened to see them.</div>
      </div>
    `;

    container.querySelector('#remBack').addEventListener('click', onBack);
  }

  return { render };
})();
