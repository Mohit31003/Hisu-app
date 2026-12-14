/* js/ui-loans.js — loans with auto amortisation */
window.FHUILoans = (() => {
  const BACK = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`;
  const money = (v) => window.FHFormat.money(v);

  function fmtDate(d) {
    try { return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); }
    catch (e) { return String(d); }
  }

  function render(container, opts) {
    const { onBack, onAdd, onEdit, onDelete, onCorrect, onNotify } = opts;
    const loans = window.FHStore.liabilities();
    const emi = loans.reduce((s, l) => s + (window.FHLoans.schedule(l).emi || 0), 0);
    const out = loans.reduce((s, l) => s + (window.FHLoans.schedule(l).outstanding || 0), 0);
    const equity = window.FHLoans.propertyEquity(window.FHStore.instruments(), loans);

    container.innerHTML = `
      <div class="calc-card">
        <div class="calc-header">
          <div class="calc-title-group">
            <button type="button" id="loanBack" class="back-btn" aria-label="Back">${BACK}</button>
            <h2 class="calc-title">Loans &amp; EMIs</h2>
          </div>
        </div>

        ${loans.length ? `
          <div class="money-sub" style="margin-bottom:12px;">Outstanding ${money(out)} · EMI ${money(emi)} / month</div>
          ${loans.map((l) => {
            const s = window.FHLoans.schedule(l);
            return `
              <div class="inst-card">
                <div class="inst-top">
                  <div>
                    <div class="inst-title">${l.name}</div>
                    <div class="inst-sub">${window.FHLoans.typeOf(l.type).label}${l.rate ? ' · ' + l.rate + '%' : ''}${s.auto ? ' · auto' : ' · manual'}</div>
                  </div>
                  <div class="inst-actions">
                    <button type="button" class="inst-btn" data-edit-loan="${l.id}">Edit</button>
                    <button type="button" class="inst-del" data-del-loan="${l.id}" aria-label="Delete">✕</button>
                  </div>
                </div>

                <div class="inst-value">${money(s.outstanding)}</div>
                <div class="inst-line">EMI ${money(s.emi)}${l.emiDay ? ' · due on ' + l.emiDay : ''}</div>

                ${s.auto ? `
                  <div class="inst-progress"><span style="width:${s.progress.toFixed(1)}%"></span></div>
                  <div class="inst-foot">${s.monthsPaid} of ${s.totalMonths} EMIs paid · interest so far ${money(s.interestPaid)}${s.payoffDate ? ' · ends ' + fmtDate(s.payoffDate) : ''}</div>
                  ${s.correctedOn ? `<div class="alloc-tag muted">Balance updated ${s.correctedOn}</div>` : ''}
                  <button type="button" class="inst-btn" data-correct-loan="${l.id}" style="margin-top:8px;">Correct balance</button>
                ` : `<div class="inst-foot">Balance you entered${s.correctedOn ? ' · updated ' + s.correctedOn : ''}</div>`}

                ${l.linkedHoldingId ? '<div class="alloc-tag muted">Linked to a property</div>' : ''}
              </div>
            `;
          }).join('')}
        ` : `
          <div class="empty-state">
            <div class="empty-title">No loans added</div>
            <div class="empty-text">Add a home loan, car loan or credit card to see your real net worth.</div>
          </div>
        `}

        <button type="button" id="addLoan" class="secondary-btn full-width" style="margin-top:10px;">Add loan</button>

        ${equity.length ? `
          <div class="section-label" style="margin-top:16px;">Property equity</div>
          ${equity.map((e) => `<div class="rate-row"><span>${e.property.label}</span><strong>${money(e.equity)}</strong></div>`).join('')}
        ` : ''}

        <div class="rate-note">Auto loans reduce on their own as EMIs pass. If your bank changes the rate, edit the loan or tap Correct balance.</div>
      </div>
    `;

    container.querySelector('#loanBack').addEventListener('click', onBack);
    container.querySelector('#addLoan').addEventListener('click', onAdd);
    container.querySelectorAll('[data-edit-loan]').forEach((el) => {
      el.addEventListener('click', () => onEdit(el.dataset.editLoan));
    });
    container.querySelectorAll('[data-del-loan]').forEach((el) => {
      el.addEventListener('click', () => {
        window.FHStore.deleteLiability(el.dataset.delLoan);
        if (onNotify) onNotify('Loan deleted');
        render(container, opts);
      });
    });
    container.querySelectorAll('[data-correct-loan]').forEach((el) => {
      el.addEventListener('click', () => onCorrect(el.dataset.correctLoan));
    });
  }

  function form(container, opts) {
    const { id, onSave, onCancel, onNotify } = opts;
    const types = window.FHLoans.TYPES;
    const existing = id ? window.FHStore.getLiability(id) : null;
    const val = (k, f) => (existing && existing[k] !== undefined && existing[k] !== null ? existing[k] : f);

    const properties = window.FHStore.instruments()
      .map((h) => ({ h, r: window.FHInstruments.compute(h) }))
      .filter((x) => x.r.type.kind === 'manual');

    container.innerHTML = `
      <div class="calc-card">
        <div class="calc-header">
          <div class="calc-title-group">
            <button type="button" id="lfBack" class="back-btn" aria-label="Back">${BACK}</button>
            <h2 class="calc-title">${existing ? 'Edit loan' : 'Add loan'}</h2>
          </div>
        </div>

        <div class="form-grid">
          <label class="form-field">
            <span>Name</span>
            <input id="lfName" type="text" value="${val('name', '')}" placeholder="e.g. SBI home loan" />
          </label>

          <label class="form-field">
            <span>Type</span>
            <select id="lfType">
              ${types.map((t) => `<option value="${t.id}" ${t.id === val('type', 'home-loan') ? 'selected' : ''}>${t.label}</option>`).join('')}
            </select>
          </label>

          <label class="form-field">
            <span>How do you want to track it?</span>
            <select id="lfMode">
              <option value="auto" ${val('trackMode', 'auto') === 'auto' ? 'selected' : ''}>Auto — reduce as EMIs pass</option>
              <option value="manual" ${val('trackMode', 'auto') === 'manual' ? 'selected' : ''}>Manual — I enter the balance</option>
            </select>
          </label>
        </div>

        <div id="autoFields">
          <div class="form-grid" style="margin-top:12px;">
            <label class="form-field">
              <span>Loan amount (₹)</span>
              <input id="lfPrincipal" type="number" inputmode="numeric" value="${val('principal', '')}" placeholder="e.g. 4000000" />
            </label>
            <label class="form-field">
              <span>Interest rate (% p.a.)</span>
              <input id="lfRate" type="number" step="0.05" value="${val('rate', '')}" placeholder="e.g. 8.6" />
            </label>
            <label class="form-field">
              <span>Tenure (months)</span>
              <input id="lfTenure" type="number" inputmode="numeric" value="${val('tenureMonths', '')}" placeholder="e.g. 240" />
            </label>
            <label class="form-field">
              <span>First EMI date</span>
              <input id="lfFirst" type="date" value="${val('firstEmiDate', '')}" />
            </label>
            <label class="form-field">
              <span>EMI due day (1-28)</span>
              <input id="lfDay" type="number" min="1" max="28" inputmode="numeric" value="${val('emiDay', 5)}" />
            </label>
            <label class="form-field">
              <span>EMI (₹) — leave blank to calculate</span>
              <input id="lfEmi" type="number" inputmode="numeric" value="${val('emi', '')}" placeholder="auto" />
            </label>
          </div>
        </div>

        <div id="manualFields" style="display:none;">
          <div class="form-grid" style="margin-top:12px;">
            <label class="form-field">
              <span>Outstanding amount (₹)</span>
              <input id="lfOut" type="number" inputmode="numeric" value="${val('outstanding', '')}" placeholder="e.g. 3500000" />
            </label>
            <label class="form-field">
              <span>Monthly EMI (₹)</span>
              <input id="lfEmiManual" type="number" inputmode="numeric" value="${val('emi', '')}" placeholder="e.g. 32000" />
            </label>
          </div>
        </div>

        <div class="form-grid" style="margin-top:12px;">
          <label class="form-field">
            <span>Linked property (optional)</span>
            <select id="lfLink">
              <option value="">Not linked</option>
              ${properties.map((x) => `<option value="${x.h.id}" ${x.h.id === val('linkedHoldingId', '') ? 'selected' : ''}>${x.r.label} · ${money(x.r.currentValue)}</option>`).join('')}
            </select>
          </label>
        </div>

        <button type="button" id="lfSave" class="secondary-btn full-width" style="margin-top:14px;">${existing ? 'Update loan' : 'Save loan'}</button>
        <div class="rate-note">Auto mode needs the loan amount, rate, tenure and first EMI date. Enter the balance from your bank app any time with Correct balance.</div>
      </div>
    `;

    const modeSel = container.querySelector('#lfMode');
    const autoFields = container.querySelector('#autoFields');
    const manualFields = container.querySelector('#manualFields');

    function applyMode() {
      const auto = modeSel.value === 'auto';
      autoFields.style.display = auto ? '' : 'none';
      manualFields.style.display = auto ? 'none' : '';
    }
    modeSel.addEventListener('change', applyMode);
    applyMode();

    container.querySelector('#lfBack').addEventListener('click', onCancel);

    container.querySelector('#lfSave').addEventListener('click', () => {
      const name = (container.querySelector('#lfName').value || '').trim();
      if (!name) { if (onNotify) onNotify('Give the loan a name'); return; }

      const auto = modeSel.value === 'auto';
      const principal = Number(container.querySelector('#lfPrincipal').value) || 0;
      const rate = Number(container.querySelector('#lfRate').value) || 0;
      const tenure = Number(container.querySelector('#lfTenure').value) || 0;
      const emiAuto = Number(container.querySelector('#lfEmi').value) || 0;
      const emiManual = Number(container.querySelector('#lfEmiManual').value) || 0;
      const outstanding = Number(container.querySelector('#lfOut').value) || 0;

      if (auto && (principal <= 0 || tenure <= 0)) { if (onNotify) onNotify('Enter loan amount and tenure'); return; }
      if (!auto && outstanding <= 0) { if (onNotify) onNotify('Enter the outstanding amount'); return; }

      const emi = auto
        ? (emiAuto > 0 ? emiAuto : window.FHLoans.emiFor(principal, rate, tenure))
        : emiManual;

      window.FHStore.saveLiability({
        id: existing ? existing.id : 'loan-' + Date.now(),
        name,
        type: container.querySelector('#lfType').value,
        trackMode: auto ? 'auto' : 'manual',
        principal,
        rate,
        tenureMonths: tenure,
        firstEmiDate: container.querySelector('#lfFirst').value || null,
        emiDay: Math.min(28, Math.max(1, Number(container.querySelector('#lfDay').value) || 5)),
        emi: Math.round(emi),
        outstanding,
        balanceOverride: existing ? existing.balanceOverride : null,
        balanceUpdatedOn: existing ? existing.balanceUpdatedOn : null,
        linkedHoldingId: container.querySelector('#lfLink').value || null
      });
      onSave();
    });
  }

  return { render, form };
})();
