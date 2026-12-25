/* js/ui-networth.js */
window.FHUINetWorth = (() => {
  const BACK = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`;
  const money = (v) => window.FHFormat.money(v);

  function render(container, opts) {
    const { onBack, onAddLiability, onEditLiability, onDeleteLiability, onNotify, onOpenHoldings, onOpenNumbers, onOpenLoans, onOpenGoals } = opts;
    const holdings = window.FHStore.instruments();
    const liabilities = window.FHStore.liabilities();
    const profile = window.FHStore.profile();
    const nw = window.FHNetWorth.compute(holdings, liabilities);

    const income = Number(profile.income) || 0;
    const emiShare = income > 0 ? (nw.emiTotal / income) * 100 : null;

    container.innerHTML = `
      <div class="calc-card">
        <div class="calc-header">
          <div class="calc-title-group">
            <button type="button" id="nwBack" class="back-btn" aria-label="Back">${BACK}</button>
            <h2 class="calc-title">Net worth</h2>
          </div>
        </div>

        <div class="nw-hero ${nw.netWorth < 0 ? 'neg' : ''}">
          <div class="nw-label">Net worth</div>
          <div class="nw-value">${money(nw.netWorth)}</div>
          <div class="nw-sub">Assets ${money(nw.assetsTotal)} − Liabilities ${money(nw.debtTotal)}</div>
        </div>

        <div class="nw-inputs">
          <button type="button" class="nw-input-btn" id="nwHoldings">
            <span class="nw-in-ic">＋</span><span>Holdings</span>
          </button>
          <button type="button" class="nw-input-btn" id="nwNumbers">
            <span class="nw-in-ic">＋</span><span>Budget</span>
          </button>
          <button type="button" class="nw-input-btn" id="nwLoans">
            <span class="nw-in-ic">＋</span><span>Loans</span>
          </button>
          <button type="button" class="nw-input-btn" id="nwGoals">
            <span class="nw-in-ic">＋</span><span>Goals</span>
          </button>
        </div>

        ${(function () {
          const list = window.FHInsights ? window.FHInsights.top(3) : [];
          if (!list.length) return '';
          return `<div class="nw-insight">
            <div class="nw-insight-head">Insights</div>
            ${list.map((x) => `
              <div class="nw-insight-row">
                <div class="nw-insight-title">${x.title}</div>
                <div class="nw-insight-body">${x.body}</div>
              </div>`).join('')}
          </div>`;
        })()}

        <div class="section-label">Assets</div>
        ${nw.assetRows.length ? nw.assetRows.map((r) => `
          <div class="rate-row"><span>${r.label}</span><strong>${money(r.value)}</strong></div>
        `).join('') : `<div class="rate-note">No holdings yet. Add one in My Money.</div>`}

        <div class="section-label" style="margin-top:16px;">Liabilities</div>
        ${nw.liabRows.length ? nw.liabRows.map((r) => `
          <div class="liab-row">
            <div class="liab-main">
              <div class="liab-title">${r.item.name}</div>
              <div class="liab-sub">${r.type.label}${r.rate ? ' · ' + r.rate + '%' : ''}${r.emi ? ' · EMI ' + money(r.emi) : ''}</div>
            </div>
            <div class="liab-amt"><strong>${money(r.outstanding)}</strong></div>
          </div>
        `).join('') : `<div class="rate-note">No liabilities added. Add a loan or credit card due to see your true net worth.</div>`}

        <div class="rate-note" style="margin-top:10px;">Loans and credit cards are added in Budget. They come here automatically.</div>

        ${(function () {
          const eq = window.FHLoans.propertyEquity(holdings, liabilities);
          if (!eq.length) return '';
          return `<div class="section-label" style="margin-top:16px;">Property equity</div>` +
            eq.map((e) => `<div class="rate-row"><span>${e.property.label}</span><strong>${money(e.equity)}</strong></div>`).join('') +
            `<div class="rate-note">Value minus the loan on it — your real ownership.</div>`;
        })()}
        ${emiShare !== null ? `<div class="rate-note">Your EMIs are ${emiShare.toFixed(0)}% of monthly income. Lenders usually prefer this under 40%.</div>` : ''}
        ${nw.debtRatio > 0 ? `<div class="rate-note">Liabilities are ${nw.debtRatio.toFixed(0)}% of your assets.</div>` : ''}
      </div>
    `;

    container.querySelector('#nwBack').addEventListener('click', onBack);

    const bind = (id, fn) => {
      const el = container.querySelector('#' + id);
      if (el && typeof fn === 'function') el.addEventListener('click', fn);
    };
    bind('nwHoldings', onOpenHoldings);
    bind('nwNumbers', onOpenNumbers);
    bind('nwLoans', onOpenLoans);
    bind('nwGoals', onOpenGoals);
  }

  function form(container, opts) {
    const { id, onSave, onCancel, onNotify } = opts;
    const types = window.FHNetWorth.TYPES;
    const existing = id ? window.FHStore.getLiability(id) : null;
    const val = (k, f) => (existing && existing[k] !== undefined && existing[k] !== null ? existing[k] : f);

    container.innerHTML = `
      <div class="calc-card">
        <div class="calc-header">
          <div class="calc-title-group">
            <button type="button" id="liabBack" class="back-btn" aria-label="Back">${BACK}</button>
            <h2 class="calc-title">${existing ? 'Edit liability' : 'Add liability'}</h2>
          </div>
        </div>

        <div class="form-grid">
          <label class="form-field">
            <span>Name</span>
            <input id="lName" type="text" value="${val('name', '')}" placeholder="e.g. SBI home loan" />
          </label>

          <label class="form-field">
            <span>Type</span>
            <select id="lType">
              ${types.map((t) => `<option value="${t.id}" ${t.id === val('type', 'home-loan') ? 'selected' : ''}>${t.label}</option>`).join('')}
            </select>
          </label>

          <label class="form-field">
            <span>Outstanding amount (₹)</span>
            <input id="lOut" type="number" inputmode="numeric" value="${val('outstanding', '')}" placeholder="e.g. 3500000" />
          </label>

          <label class="form-field">
            <span>Monthly EMI (₹) — optional</span>
            <input id="lEmi" type="number" inputmode="numeric" value="${val('emi', '')}" placeholder="e.g. 32000" />
          </label>

          <label class="form-field">
            <span>Interest rate (% p.a.) — optional</span>
            <input id="lRate" type="number" step="0.05" value="${val('rate', '')}" placeholder="e.g. 8.6" />
          </label>
        </div>

        <button type="button" id="liabSave" class="secondary-btn full-width" style="margin-top:14px;">${existing ? 'Update liability' : 'Save liability'}</button>
        <div class="rate-note">Enter the outstanding balance from your latest statement, not the original loan amount.</div>
      </div>
    `;

    container.querySelector('#liabBack').addEventListener('click', onCancel);

    container.querySelector('#liabSave').addEventListener('click', () => {
      const name = (container.querySelector('#lName').value || '').trim();
      const outstanding = Number(container.querySelector('#lOut').value) || 0;
      if (!name) { if (onNotify) onNotify('Give the liability a name'); return; }
      if (outstanding <= 0) { if (onNotify) onNotify('Enter the outstanding amount'); return; }

      window.FHStore.saveLiability({
        id: existing ? existing.id : 'liab-' + Date.now(),
        name,
        type: container.querySelector('#lType').value,
        outstanding,
        emi: Number(container.querySelector('#lEmi').value) || 0,
        rate: Number(container.querySelector('#lRate').value) || 0
      });
      onSave();
    });
  }

  return { render, form };
})();
