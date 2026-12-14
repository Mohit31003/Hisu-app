/* js/ui/ui-profile-edit.js — profile form (About you se alag) */
window.FHUIProfileEdit = (() => {
  const BACK = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`;

  function render(container, { onBack, onNotify }) {
    const p = window.FHStore.profile();

    container.innerHTML = `
      <div class="calc-card">
        <div class="calc-header">
          <div class="calc-title-group">
            <button type="button" id="peBack" class="back-btn" aria-label="Back">${BACK}</button>
            <h2 class="calc-title">Your details</h2>
          </div>
        </div>

        <div class="form-grid">
          <label class="form-field">
            <span>Your name</span>
            <input id="peName" type="text" value="${p.name || ''}" placeholder="e.g. Mohit" />
          </label>

          <label class="form-field">
            <span>Age</span>
            <input id="peAge" type="number" inputmode="numeric" value="${p.age || ''}" placeholder="e.g. 29" />
          </label>

          <label class="form-field">
            <span>Retirement age</span>
            <input id="peRetire" type="number" inputmode="numeric" value="${p.retireAge || 60}" placeholder="60" />
          </label>

          <label class="form-field">
            <span>People who depend on your income</span>
            <input id="peDep" type="number" inputmode="numeric" value="${p.dependents || ''}" placeholder="e.g. 2" />
          </label>

          <label class="form-field">
            <span>Risk comfort</span>
            <select id="peRisk">
              ${['Low', 'Medium', 'High'].map((r) => `<option value="${r}" ${(p.risk || 'Medium') === r ? 'selected' : ''}>${r}</option>`).join('')}
            </select>
          </label>

          <label class="form-field">
            <span>Tax slab (%)</span>
            <select id="peSlab">
              ${[0, 5, 10, 15, 20, 30].map((s) => `<option value="${s}" ${Number(p.slab || 0) === s ? 'selected' : ''}>${s}%</option>`).join('')}
            </select>
          </label>
        </div>

        <button type="button" id="peSave" class="secondary-btn full-width" style="margin-top:14px;">Save details</button>
        <div class="rate-note">Age and retirement age set your retirement horizon. Risk comfort and tax slab pre-fill the calculators. Everything stays on this phone — no login, no server.</div>
      </div>
    `;

    container.querySelector('#peBack').addEventListener('click', onBack);
    container.querySelector('#peSave').addEventListener('click', () => {
      window.FHStore.setProfile({
        name: (container.querySelector('#peName').value || '').trim(),
        age: Number(container.querySelector('#peAge').value) || 0,
        retireAge: Number(container.querySelector('#peRetire').value) || 60,
        dependents: Number(container.querySelector('#peDep').value) || 0,
        risk: container.querySelector('#peRisk').value,
        slab: Number(container.querySelector('#peSlab').value) || 0
      });
      if (onNotify) onNotify('Details saved');
      onBack();
    });
  }

  return { render };
})();
