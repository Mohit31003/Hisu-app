/* js/ui-compare.js */
window.FHUICompare = (() => {
  const SLABS = [0, 5, 10, 15, 20, 30];

  function money(v) { return window.FHFormat.money(v); }

  function render(container, opts) {
    const { onNotify, onBack } = opts || {};
    const types = window.FHCompare.TYPES;
    let options = [
      { type: 'fd', amount: 100000, rate: window.FHCompare.defaultRate(window.FHCompare.typeOf('fd')), years: 5 },
      { type: 'ppf', amount: 100000, rate: window.FHCompare.defaultRate(window.FHCompare.typeOf('ppf')), years: 15 }
    ];
    let ctx = { slab: 30, inflation: 6 };

    container.innerHTML = `
      ${typeof onBack === 'function' ? '<button type="button" id="cmpBack" class="back-btn" aria-label="Back"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg></button>' : ''}
      <div class="page-head">
        <h1 class="page-title">Compare</h1>
        <p class="page-sub">Put 2 or 3 investment options side by side</p>
      </div>

      <div class="tools-card">
        <div class="section-label">Your situation</div>
        <div class="profile-grid">
          <label class="profile-field">
            <span>Your tax slab</span>
            <select id="cmpSlab" class="field-select">
              ${SLABS.map((s) => `<option value="${s}" ${s === 30 ? 'selected' : ''}>${s}%</option>`).join('')}
            </select>
          </label>
          <label class="profile-field">
            <span>Inflation (% p.a.)</span>
            <input id="cmpInflation" type="number" step="0.5" value="6" />
          </label>
        </div>
      </div>

      <div id="cmpOptions"></div>

      <div class="tools-card" id="cmpAddWrap">
        <button type="button" id="cmpAdd" class="secondary-btn full-width">+ Add third option</button>
      </div>

      <div id="cmpResult"></div>
    `;

    const optionsWrap = container.querySelector('#cmpOptions');
    const resultWrap = container.querySelector('#cmpResult');
    const addWrap = container.querySelector('#cmpAddWrap');

    function optionCard(opt, idx) {
      const t = window.FHCompare.typeOf(opt.type);
      const isMonthly = t.mode === 'monthly';
      return `
        <div class="tools-card cmp-card" data-idx="${idx}">
          <div class="cmp-top">
            <div class="section-label" style="margin:0;">Option ${String.fromCharCode(65 + idx)}</div>
            ${options.length > 2 ? `<button type="button" class="inst-del" data-remove="${idx}" aria-label="Remove">✕</button>` : ''}
          </div>

          <label class="form-field" style="margin-top:10px;">
            <span>Instrument</span>
            <select data-field="type" data-idx="${idx}" class="field-select">
              ${types.map((x) => `<option value="${x.id}" ${x.id === opt.type ? 'selected' : ''}>${x.label}</option>`).join('')}
            </select>
          </label>

          <div class="profile-grid" style="margin-top:10px;">
            <label class="profile-field">
              <span>${isMonthly ? 'Monthly amount (₹)' : 'Amount (₹)'}</span>
              <input data-field="amount" data-idx="${idx}" type="number" inputmode="numeric" value="${opt.amount}" />
            </label>
            <label class="profile-field">
              <span>Rate (% p.a.)</span>
              <input data-field="rate" data-idx="${idx}" type="number" step="0.05" value="${opt.rate}" />
            </label>
          </div>

          <label class="profile-field" style="margin-top:10px;">
            <span>Years</span>
            <input data-field="years" data-idx="${idx}" type="number" step="1" value="${opt.years}" />
          </label>
        </div>
      `;
    }

    function paintOptions() {
      optionsWrap.innerHTML = options.map(optionCard).join('');
      addWrap.style.display = options.length < 3 ? '' : 'none';

      optionsWrap.querySelectorAll('[data-field]').forEach((el) => {
        el.addEventListener('input', () => {
          const idx = Number(el.dataset.idx);
          const field = el.dataset.field;
          if (field === 'type') {
            const t = window.FHCompare.typeOf(el.value);
            options[idx].type = el.value;
            options[idx].rate = window.FHCompare.defaultRate(t);
            options[idx].years = t.years;
            paintOptions();
          } else {
            options[idx][field] = Number(el.value) || 0;
          }
          paintResult();
        });
      });

      optionsWrap.querySelectorAll('[data-remove]').forEach((el) => {
        el.addEventListener('click', () => {
          options.splice(Number(el.dataset.remove), 1);
          paintOptions();
          paintResult();
        });
      });
    }

    function paintResult() {
      const res = window.FHCompare.run(options, ctx);
      if (!res.rows.length) { resultWrap.innerHTML = ''; return; }

      const head = res.rows.map((r) => `<th>${r.label}</th>`).join('');
      const row = (label, fn) => `<tr><td class="cmp-row-label">${label}</td>${res.rows.map((r) => `<td>${fn(r)}</td>`).join('')}</tr>`;

      const maxPost = Math.max.apply(null, res.rows.map((r) => r.postTax)) || 1;

      const best = res.best;
      const winnerLine = best
        ? `<div class="cmp-winner">${best.label} gives the highest post-tax return: <strong>${best.cagr.toFixed(1)}% per year</strong>${res.worst && res.worst !== best ? ` — ${money(res.spread)} more at maturity than ${res.worst.label}` : ''}.</div>`
        : '';

      resultWrap.innerHTML = `
        <div class="tools-card">
          <div class="section-label">Result</div>
          <div class="cmp-table-wrap">
            <table class="cmp-table">
              <thead><tr><th></th>${head}</tr></thead>
              <tbody>
                ${row('Invested', (r) => money(r.invested))}
                ${row('Maturity (pre-tax)', (r) => money(r.maturity))}
                ${row('Tax', (r) => r.tax > 0 ? '−' + money(r.tax) : 'Nil')}
                ${row('Post-tax value', (r) => `<strong>${money(r.postTax)}</strong>`)}
                ${row("In today's money", (r) => money(r.realValue))}
                ${row('Post-tax return p.a.', (r) => `<strong>${r.cagr.toFixed(1)}%</strong>`)}
              </tbody>
            </table>
          </div>

          <div class="cmp-bars">
            ${res.rows.map((r) => `
              <div class="cmp-bar-row">
                <span class="cmp-bar-label">${r.label}</span>
                <div class="cmp-bar-track"><span style="width:${(r.postTax / maxPost * 100).toFixed(1)}%"></span></div>
                <span class="cmp-bar-value">${money(r.postTax)}</span>
              </div>
            `).join('')}
          </div>

          ${winnerLine}
          <div class="rate-note">Post-tax figures use your slab. Equity options assume 12% return and 12.5% LTCG above 1.25 lakh. This is a projection, not advice — confirm rates before investing.</div>
          <button type="button" id="cmpCsv" class="secondary-btn full-width" style="margin-top:10px;">Save as CSV</button>
          <div id="cmpOffer" style="margin-top:10px;"></div>
        </div>
      `;

      const offerSlot = resultWrap.querySelector('#cmpOffer');
    /* offer removed */

      const csvBtn = resultWrap.querySelector('#cmpCsv');
      if (csvBtn) csvBtn.addEventListener('click', async () => {
        const labels = res.rows.map((r) => r.label);
        const num = (v) => Math.round(Number(v) || 0);
        const rows = [
          ['HISU', 'Compare'],
          ['Date', new Date().toISOString().slice(0, 10)],
          ['Tax slab (%)', ctx.slab],
          ['Inflation (%)', ctx.inflation],
          [],
          ['Parameter'].concat(labels),
          ['Invested (Rs)'].concat(res.rows.map((r) => num(r.invested))),
          ['Maturity pre-tax (Rs)'].concat(res.rows.map((r) => num(r.maturity))),
          ['Tax (Rs)'].concat(res.rows.map((r) => num(r.tax))),
          ['Post-tax value (Rs)'].concat(res.rows.map((r) => num(r.postTax))),
          ["In today's money (Rs)"].concat(res.rows.map((r) => num(r.realValue))),
          ['Post-tax return p.a. (%)'].concat(res.rows.map((r) => Number(r.cagr).toFixed(2))),
          ['Rank'].concat(res.rows.map((r, i) => i + 1))
        ];
        if (res.best) rows.push(['Highest post-tax return', res.best.label]);

        const esc = (s) => '"' + String(s === undefined || s === null ? '' : s).replace(/"/g, '""') + '"';
        const csv = rows.map((r) => r.map(esc).join(',')).join('\n');
        const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
        const name = 'hisu-compare-' + new Date().toISOString().slice(0, 10) + '.csv';
        const saved = window.FHSaveFile
          ? await window.FHSaveFile.save(name, blob)
          : (function () { const u = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = u; a.download = name; a.click(); URL.revokeObjectURL(u); return { ok: true }; })();
        if (typeof onNotify === 'function') {
          if (saved && saved.ok) onNotify(saved.where === 'documents' ? 'CSV saved in Documents/HISU' : (saved.where === 'share' ? 'CSV ready to save' : 'CSV downloaded'));
          else onNotify('CSV could not be saved');
        }
      });
    }

    const cmpBack = container.querySelector('#cmpBack');
    if (cmpBack && typeof onBack === 'function') cmpBack.addEventListener('click', onBack);

    container.querySelector('#cmpSlab').addEventListener('change', (e) => {
      ctx.slab = Number(e.target.value) || 0;
      paintResult();
    });
    container.querySelector('#cmpInflation').addEventListener('input', (e) => {
      ctx.inflation = Number(e.target.value) || 0;
      paintResult();
    });
    container.querySelector('#cmpAdd').addEventListener('click', () => {
      if (options.length >= 3) return;
      const t = window.FHCompare.typeOf('nsc');
      options.push({ type: 'nsc', amount: 100000, rate: window.FHCompare.defaultRate(t), years: t.years });
      paintOptions();
      paintResult();
    });

    paintOptions();
    paintResult();
  }

  return { render };
})();
