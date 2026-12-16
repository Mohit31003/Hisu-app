/* js/ui-instrument-form.js — category → type → clean form */
window.FHUIInstrumentForm = (() => {
  const BACK = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`;
  const LAST_KEY = 'hisu_last_holding_type_v1';
  const money = (v) => window.FHFormat.money(v);

  function types() { return window.FHInstrumentTypes || []; }
  function cats() { return window.FHInstrumentCategories || []; }
  function typeOf(id) { return types().filter((t) => t.id === id)[0] || null; }

  function lastType() {
    try { return localStorage.getItem(LAST_KEY) || ''; } catch (e) { return ''; }
  }
  function setLastType(id) {
    try { localStorage.setItem(LAST_KEY, id); } catch (e) {}
  }

  function chips(values, key) {
    return `<div class="amt-chips">${values.map((v) => `<button type="button" class="amt-chip" data-set="${key}" data-val="${v}">${window.FHFormat.money(v)}</button>`).join('')}</div>`;
  }

  function render(container, opts) {
    const { onSave, onCancel, onNotify } = opts;
    const existing = opts.existing || null;
    const startType = existing ? existing.type : (opts.type || '');
    let step = startType ? 3 : 1;
    let catId = startType ? (typeOf(startType) || {}).category : null;
    let typeId = startType;

    function paint() {
      if (step === 1) return paintCategories();
      if (step === 2) return paintTypes();
      return paintForm();
    }

    /* ---------- category picker ---------- */
    function paintCategories() {
      const last = lastType();
      const lastT = last ? typeOf(last) : null;

      container.innerHTML = `
        <div class="calc-card">
          <div class="calc-header">
            <div class="calc-title-group">
              <button type="button" id="ifBack" class="back-btn" aria-label="Back">${BACK}</button>
              <h2 class="calc-title">Add holding</h2>
            </div>
          </div>

          ${lastT ? `<button type="button" class="quick-again" data-type="${lastT.id}">
            <span class="quick-again-label">Add another</span>
            <span class="quick-again-name">${lastT.label}</span>
          </button>` : ''}

          <div class="cat-pick">
            ${cats().map((c) => `
              <button type="button" class="pick-card" data-cat="${c.id}" style="--box-color:${c.color};--box-soft:${c.soft};">
                <span class="pick-title">${c.label}</span>
                <span class="pick-sub">${c.sub}</span>
              </button>
            `).join('')}
          </div>
        </div>
      `;

      container.querySelector('#ifBack').addEventListener('click', onCancel);
      container.querySelectorAll('[data-cat]').forEach((el) => {
        el.addEventListener('click', () => { catId = el.dataset.cat; step = 2; paint(); });
      });
      const again = container.querySelector('.quick-again');
      if (again) again.addEventListener('click', () => { typeId = again.dataset.type; step = 3; paint(); });
    }

    /* ---------- type picker ---------- */
    function paintTypes() {
      const list = types().filter((t) => t.category === catId);
      const cat = cats().filter((c) => c.id === catId)[0] || { label: 'Add holding', color: '#0f766e' };

      if (list.length === 1) { typeId = list[0].id; step = 3; return paintForm(); }

      container.innerHTML = `
        <div class="calc-card">
          <div class="calc-header">
            <div class="calc-title-group">
              <button type="button" id="ifBack" class="back-btn" aria-label="Back">${BACK}</button>
              <h2 class="calc-title">${cat.label}</h2>
            </div>
          </div>
          <div class="type-pick">
            ${list.map((t) => `
              <button type="button" class="pick-row" data-type="${t.id}">
                <span class="pick-row-main">
                  <span class="pick-row-title">${t.label}</span>
                  <span class="pick-row-sub">${typeHint(t)}</span>
                </span>
                <span class="pick-row-arrow">›</span>
              </button>
            `).join('')}
          </div>
        </div>
      `;

      container.querySelector('#ifBack').addEventListener('click', () => { step = 1; paint(); });
      container.querySelectorAll('[data-type]').forEach((el) => {
        el.addEventListener('click', () => { typeId = el.dataset.type; step = 3; paint(); });
      });
    }

    function typeHint(t) {
      if (t.locked) return 'Government rate · ' + t.defaultRate + '%';
      if (t.kind === 'lumpsum') return 'Fixed rate, fixed tenure';
      if (t.kind === 'recurring') return 'Monthly deposit';
      if (t.kind === 'yearly') return 'Yearly deposit';
      if (t.kind === 'payout') return 'Regular payout';
      if (t.kind === 'market') return 'You update the price';
      if (t.kind === 'cash') return 'No return, part of net worth';
      return 'You update the value';
    }

    /* ---------- form ---------- */
    function paintForm() {
      const t = typeOf(typeId) || types()[0];
      const v = (k, f) => (existing && existing[k] !== undefined && existing[k] !== null ? existing[k] : f);
      const today = new Date().toISOString().slice(0, 10);
      const cat = cats().filter((c) => c.id === t.category)[0] || { color: '#0f766e', soft: '#e6f4f1' };

      const isMarket = t.kind === 'market';
      const isCash = t.kind === 'cash';
      const isManual = t.kind === 'manual';
      const rateLocked = !!t.locked;

      container.innerHTML = `
        <div class="calc-card">
          <div class="calc-header">
            <div class="calc-title-group">
              <button type="button" id="ifBack" class="back-btn" aria-label="Back">${BACK}</button>
              <h2 class="calc-title">${existing ? 'Edit ' + (existing.nickname || t.label) : t.label}</h2>
            </div>
          </div>

          <div class="form-grid">
            <label class="form-field">
              <span>${isMarket ? 'Symbol / fund name' : 'Name'}</span>
              <input id="fName" type="text" value="${v('nickname', '')}" placeholder="${isMarket ? 'e.g. RELIANCE' : 'e.g. SBI ' + t.label}" />
            </label>
          </div>

          ${isMarket ? `
            <div class="form-grid">
              <label class="form-field"><span>Quantity / units</span>
                <input id="fQty" type="number" step="0.001" inputmode="decimal" value="${v('qty', '')}" placeholder="50" /></label>
              <label class="form-field"><span>Average buy price (₹)</span>
                <input id="fAvg" type="number" step="0.01" inputmode="decimal" value="${v('avgPrice', '')}" placeholder="2450" /></label>
            </div>
            <div class="form-grid">
              <label class="form-field"><span>Last price you saw (₹)</span>
                <input id="fCurPrice" type="number" step="0.01" inputmode="decimal" value="${v('currentPrice', '')}" placeholder="2610" /></label>
              <label class="form-field"><span>Price date</span>
                <input id="fPriceDate" type="date" value="${v('priceAsOf', today)}" /></label>
            </div>
            <div class="rate-note">Market holdings stay offline — you update the price whenever you want.</div>
          ` : ''}

          ${isCash ? `
            <label class="form-field"><span>${t.amountLabel || 'Balance'} (₹)</span>
              <input id="fAmount" class="num-input" type="number" inputmode="numeric" value="${v('amount', '')}" placeholder="e.g. 80000" /></label>
          ` : ''}

          ${isManual ? `
            <label class="form-field"><span>Purchase value (₹)</span>
              <input id="fAmount" class="num-input" type="number" inputmode="numeric" value="${v('amount', '')}" placeholder="e.g. 4500000" /></label>
            ${chips([100000, 500000, 1000000, 5000000], 'amount')}
            <label class="form-field"><span>Current value (₹)</span>
              <input id="fCurrent" type="number" inputmode="numeric" value="${v('currentValue', '')}" placeholder="e.g. 5000000" /></label>
            <label class="form-field"><span>Purchase date</span>
              <input id="fStart" type="date" value="${v('startDate', today)}" /></label>
          ` : ''}

          ${(t.kind === 'lumpsum' || t.kind === 'recurring' || t.kind === 'yearly' || t.kind === 'payout') ? `
            <label class="form-field"><span>${t.amountLabel || 'Amount'} (₹)</span>
              <input id="fAmount" class="num-input" type="number" inputmode="numeric" value="${v('amount', '')}" placeholder="e.g. 200000" /></label>
            ${chips(t.kind === 'yearly' ? [25000, 50000, 100000, 150000] : [50000, 100000, 500000, 1000000], 'amount')}

            <div class="form-grid">
              <label class="form-field"><span>Interest rate (% p.a.)</span>
                <input id="fRate" type="number" step="0.05" value="${v('rate', t.defaultRate)}" ${rateLocked ? 'readonly' : ''} /></label>
              <label class="form-field"><span>Tenure — years</span>
                <input id="fTenure" type="number" step="1" min="0" value="${Math.floor(Number(v('tenureYears', t.tenureYears)) || 0)}" ${(t.kind === 'yearly' || t.kind === 'payout') ? 'readonly' : ''} /></label>
              <label class="form-field"><span>Tenure — months</span>
                <input id="fTenureMonths" type="number" step="1" min="0" max="11"
                  value="${Math.round(((Number(v('tenureYears', t.tenureYears)) || 0) % 1) * 12)}" ${(t.kind === 'yearly' || t.kind === 'payout') ? 'readonly' : ''} /></label>
            </div>
            <label class="form-field"><span>Start date</span>
              <input id="fStart" type="date" value="${v('startDate', today)}" /></label>
            ${rateLocked ? `<div class="rate-note">Government-fixed rate · updated from HISU rates. You can change the amount and dates.</div>` : ''}
          ` : ''}

          <div id="livePreview" class="live-preview"></div>

          <button type="button" id="ifSave" class="ob-next" style="margin-top:12px;">${existing ? 'Save changes' : 'Add holding'}</button>
          <button type="button" id="ifCancel" class="ob-skip">Cancel</button>
        </div>
      `;

      container.querySelector('#ifBack').addEventListener('click', () => {
        if (existing) return onCancel();
        step = 2; paint();
      });
      container.querySelector('#ifCancel').addEventListener('click', onCancel);

      // chips
      container.querySelectorAll('[data-set]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const input = container.querySelector('#fAmount');
          if (input) { input.value = btn.dataset.val; input.dispatchEvent(new Event('input', { bubbles: true })); }
        });
      });

      // live preview
      const inputs = container.querySelectorAll('input');
      inputs.forEach((i) => i.addEventListener('input', preview));

      function readForm() {
        const num = (id, f) => {
          const el = container.querySelector('#' + id);
          return el ? (Number(el.value) || 0) : f;
        };
        return {
          amount: num('fAmount', 0),
          rate: num('fRate', t.defaultRate || 0),
          tenure: (function () {
            const y = num('fTenure', t.tenureYears || 0);
            const mEl = container.querySelector('#fTenureMonths');
            const m = mEl ? (Number(mEl.value) || 0) : 0;
            const total = y + m / 12;
            return total > 0 ? total : (t.tenureYears || 0);
          })(),
          qty: num('fQty', 0),
          avgPrice: num('fAvg', 0),
          currentPrice: num('fCurPrice', 0),
          currentValue: num('fCurrent', 0),
          startDate: container.querySelector('#fStart') ? container.querySelector('#fStart').value : today,
          priceAsOf: container.querySelector('#fPriceDate') ? container.querySelector('#fPriceDate').value : today
        };
      }

      function preview() {
        const f = readForm();
        const el = container.querySelector('#livePreview');
        if (!el) return;

        let invested = 0;
        let value = 0;
        let label = '';

        if (isMarket) {
          invested = f.qty * f.avgPrice;
          value = f.qty * (f.currentPrice || f.avgPrice);
          label = 'Current value';
        } else if (isManual) {
          invested = f.amount;
          value = f.currentValue || f.amount;
          label = 'Current value';
        } else if (isCash) {
          invested = f.amount;
          value = f.amount;
          label = 'Balance';
        } else {
          const inst = {
            type: t.id, amount: f.amount, rate: f.rate, startDate: f.startDate,
            tenureYears: f.tenure, compounding: t.compounding || 4
          };
          const r = window.FHInstruments.compute(inst);
          invested = r.invested;
          value = r.currentValue;
          label = 'Value today';
        }

        if (!(value > 0)) { el.innerHTML = ''; return; }

        const gain = value - invested;
        const pct = invested > 0 ? (gain / invested) * 100 : 0;

        el.innerHTML = `
          <div class="live-row"><span>${label}</span><strong>${money(value)}</strong></div>
          ${invested > 0 && Math.abs(gain) > 0 ? `<div class="live-row"><span>Gain</span><strong>${gain >= 0 ? '+' : ''}${money(gain)} (${pct.toFixed(1)}%)</strong></div>` : ''}
        `;
      }

      preview();

      container.querySelector('#ifSave').addEventListener('click', () => {
        const f = readForm();
        const name = (container.querySelector('#fName').value || '').trim();

        if (isMarket) {
          if (!(f.qty > 0)) { if (onNotify) onNotify('Enter the quantity'); return; }
          if (!(f.avgPrice > 0)) { if (onNotify) onNotify('Enter the average buy price'); return; }
        } else if (!(f.amount > 0)) {
          if (onNotify) onNotify('Enter the amount'); return;
        }

        const inst = {
          id: existing ? existing.id : 'h-' + Date.now(),
          type: t.id,
          nickname: name || t.label,
          amount: f.amount,
          rate: f.rate,
          startDate: f.startDate,
          tenureYears: f.tenure,
          compounding: t.compounding || 4
        };

        if (isMarket) {
          inst.qty = f.qty;
          inst.avgPrice = f.avgPrice;
          inst.currentPrice = f.currentPrice || f.avgPrice;
          inst.priceAsOf = f.priceAsOf;
        }
        if (isManual) {
          inst.currentValue = f.currentValue || f.amount;
        }

        setLastType(t.id);
        const res = window.FHStore.saveInstrument(inst);
        if (res && res.ok === false) { if (onNotify) onNotify('Could not save'); return; }
        onSave(inst);
      });
    }

    paint();
  }

  return { render, typeOf };
})();
