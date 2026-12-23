/* js/ui-calculator.js */
window.FHUICalculator = (() => {
  const CHEVRON_LEFT_SVG = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`;
  const COPY_SVG = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
  const STAR_SVG = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.8 6.2 20.9l1.1-6.5L2.6 9.8l6.5-.9z"/></svg>`;
  const STAR_FILLED_SVG = `<svg class="icon" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.8 6.2 20.9l1.1-6.5L2.6 9.8l6.5-.9z"/></svg>`;
  const SHARE_SVG = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4"/><path d="m15.4 6.5-6.8 4"/></svg>`;

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  async function buildResultImageBlob(tool, out, values) {
    const W = 900;
    const H = 720;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // background
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#f0f7f4');
    bg.addColorStop(1, '#e8f2ee');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // card
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, 32, 32, W - 64, H - 64, 26);
    ctx.fill();

    // top accent
    ctx.fillStyle = '#10b981';
    roundRect(ctx, 32, 32, W - 64, 12, 6);
    ctx.fill();

    // logo mark
    ctx.fillStyle = '#10b981';
    roundRect(ctx, 64, 72, 56, 56, 16);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('₹', 92, 111);
    ctx.textAlign = 'left';

    // brand name + tagline
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('HISU', 134, 100);
    ctx.fillStyle = '#64748b';
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText('Paisa ka Pooraa Hisaab', 134, 122);

    // tool name
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(tool.name || 'Calculator', 64, 178);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText((tool.category || '') + ' · hisu.app', 64, 200);

    // hero result
    ctx.fillStyle = '#f1f7f4';
    roundRect(ctx, 64, 220, W - 128, 118, 18);
    ctx.fill();

    ctx.fillStyle = '#64748b';
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText(String(out.heroLabel || 'Result'), 88, 254);

    ctx.fillStyle = '#0f766e';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText(String(out.heroValue || ''), 88, 312);

    // metrics
    const metrics = (out.metrics || []).slice(0, 3);
    const mw = (W - 128 - (metrics.length - 1) * 14) / Math.max(1, metrics.length);
    metrics.forEach((m, i) => {
      const x = 64 + i * (mw + 14);
      ctx.fillStyle = '#f8fafc';
      roundRect(ctx, x, 356, mw, 96, 14);
      ctx.fill();
      ctx.fillStyle = '#64748b';
      ctx.font = '600 13px system-ui, sans-serif';
      ctx.fillText(String(m.label || '').slice(0, 34), x + 14, 386);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.fillText(String(m.value || '').slice(0, 20), x + 14, 420);
    });

    // inputs
    const rows = [];
    (tool.fields || []).forEach((f) => {
      if (f.locked) return;
      const v = values ? values[f.key] : null;
      if (v === undefined || v === null || v === '' || v === false) return;
      const label = String(f.label || '').replace(/\s*\(.*\)\s*$/, '');
      rows.push([label, String(v)]);
    });
    const showRows = rows.slice(0, 4);
    if (showRows.length) {
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.fillText('YOUR NUMBERS', 64, 492);
      let y = 520;
      showRows.forEach((r) => {
        ctx.fillStyle = '#64748b';
        ctx.font = '600 15px system-ui, sans-serif';
        ctx.fillText(r[0].slice(0, 40), 64, y);
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 15px system-ui, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(r[1].slice(0, 22), W - 64, y);
        ctx.textAlign = 'left';
        y += 26;
      });
    }

    // footer strip
    ctx.fillStyle = '#0f766e';
    roundRect(ctx, 32, H - 96, W - 64, 64, 0);
    ctx.fill();

    const today = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    ctx.fillStyle = 'rgba(255,255,255,.92)';
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText('Offline · No login · No ads', 64, H - 58);
    ctx.textAlign = 'right';
    ctx.fillText('hisu.app · ' + today, W - 64, H - 58);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText('Estimates for planning only. Not financial advice. Confirm rates before you act.', 64, H - 24);

    return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  }

  // ---------- yearly breakdown ----------
  function buildYearly(tool, values) {
    const num = (k) => Number(values[k]) || 0;
    const keys = Object.keys(values || {});

    let years = num('years') || num('tenureYears') || num('tenure') || num('duration') || 0;
    if (!years) years = num('months') / 12 + num('days') / 365;
    if (!years) years = num('period') || 0;
    years = Math.round(years);
    if (!isFinite(years) || years < 1) years = 1;
    if (years > 40) years = 40;

    const rateKey = keys.filter((k) => /rate/i.test(k) && typeof values[k] === 'number')[0];
    let rate = rateKey ? num(rateKey) : 0;
    if (!rate) return null;

    const monthlyKey = keys.filter((k) => /monthly|perMonth|sip|installment/i.test(k) && typeof values[k] === 'number')[0];
    const monthly = monthlyKey ? num(monthlyKey) : 0;

    const amountKey = keys.filter((k) => /principal|amount|deposit|invest|lump|corpus/i.test(k) && typeof values[k] === 'number')[0];
    const principal = amountKey ? num(amountKey) : 0;

    if (!monthly && !principal) return null;

    const rows = [];
    const r = rate / 100;

    if (monthly > 0) {
      let bal = 0;
      let inv = 0;
      const mr = r / 12;
      for (let y = 1; y <= years; y += 1) {
        for (let m = 0; m < 12; m += 1) {
          bal = bal * (1 + mr) + monthly;
          inv += monthly;
        }
        rows.push({ year: y, invested: inv, interest: bal - inv, balance: bal });
      }
    } else {
      for (let y = 1; y <= years; y += 1) {
        const bal = principal * Math.pow(1 + r, y);
        rows.push({ year: y, invested: principal, interest: bal - principal, balance: bal });
      }
    }
    return rows.length ? rows : null;
  }

  function yearlyTableHTML(rows) {
    if (!rows) return '';
    return `
      <div class="yearly-card">
        <div class="yearly-head">
          <span>YEARLY TABLE</span>
          <button type="button" id="yearlyCsv" class="yearly-csv">Copy CSV</button>
        </div>
        <div class="yearly-scroll">
          <table class="yearly-table">
            <thead>
              <tr><th>Year</th><th>Invested</th><th>Interest</th><th>Balance</th></tr>
            </thead>
            <tbody>
              ${rows.map((x) => `<tr>
                <td>${x.year}</td>
                <td>${window.FHFormat.money(Math.round(x.invested))}</td>
                <td class="yr-int">+${window.FHFormat.money(Math.round(x.interest))}</td>
                <td class="yr-bal">${window.FHFormat.money(Math.round(x.balance))}</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  function render(container, tool, { onBack, onCopy, onNotify, onOpenTool, isFavourite, onToggleFavourite, onSavePlan, initialValues, onOpenGoals, onOpenCompare, onOpenArticle }) {
    const values = {};
    (tool.fields || []).forEach((f) => {
      values[f.key] = f.default;
      if (f.locked && f.source && window.FHRates) {
        const govt = window.FHRates.get(f.source, null);
        if (govt !== null && govt !== undefined) values[f.key] = govt;
      }
    });

    // "My numbers" se defaults (agar user ne save kiye hain)
    if (tool.profileMap && window.FHStore) {
      const prof = window.FHStore.profile();
      Object.keys(tool.profileMap).forEach((key) => {
        const pk = tool.profileMap[key];
        if (prof[pk] !== undefined && prof[pk] !== null && prof[pk] !== '') values[key] = Number(prof[pk]);
      });
    }

    // saved plan se aaye inputs sabse upar
    if (initialValues) {
      Object.keys(initialValues).forEach((k) => {
        if (initialValues[k] !== undefined && initialValues[k] !== null) values[k] = initialValues[k];
      });
    }
    if (Array.isArray(tool.modes) && tool.modes.length) {
      values.mode = tool.modes[0].value;
    }

    // govt rate wale tools: default rate rates.json / bundled se lo
    if (tool.ratePath && window.FHRates && typeof window.FHRates.get === 'function') {
      const liveRate = window.FHRates.get(tool.ratePath, null);
      if (liveRate !== null && liveRate !== undefined) values.rate = liveRate;
    }

    const modesHTML = Array.isArray(tool.modes) && tool.modes.length ? `
      <div class="mode-toggle" id="modeToggle">
        ${tool.modes.map((m, i) => `
          <button type="button" data-mode="${m.value}" class="${i === 0 ? 'active' : ''}">${m.label}</button>
        `).join('')}
      </div>
    ` : '';

    const presetsHTML = Array.isArray(tool.presets) && tool.presets.length ? `
      <div>
        <div class="section-label" style="margin-bottom:6px;">Quick Presets</div>
        <div class="preset-row">
          ${tool.presets.map((p, idx) => `
            <button type="button" class="preset-chip" data-preset-idx="${idx}">${p.label}</button>
          `).join('')}
        </div>
      </div>
    ` : '';

    function buildField(f) {
      const label = `<div class="field-head"><label class="field-label" for="inp_${f.key}">${f.label}</label>`;

      if (f.locked) {
        const shown = values[f.key];
        const note = f.source && window.FHRates
          ? `Govt fixed · updated ${window.FHRates.updatedOn()}`
          : 'Fixed value';
        return `
          <div class="field-block">
            <div class="field-head">
              <span class="field-label">${f.label}</span>
              <span class="locked-value">${shown}</span>
            </div>
            <div class="field-note">${note}</div>
          </div>
        `;
      }

      if (f.type === 'select') {
        const opts = (f.options || []).map((o) => {
          const val = typeof o === 'string' ? o : o.value;
          const lab = typeof o === 'string' ? o : o.label;
          return `<option value="${val}" ${String(values[f.key]) === String(val) ? 'selected' : ''}>${lab}</option>`;
        }).join('');
        return `
          <div class="field-block">
            ${label.replace('for="inp_' + f.key + '"', 'for="sel_' + f.key + '"')}</div>
            <select id="sel_${f.key}" class="field-select">${opts}</select>
            ${f.hint ? `<div class="field-note">${f.hint}</div>` : ''}
          </div>
        `;
      }

      if (f.type === 'toggle') {
        return `
          <div class="field-block">
            <div class="field-head">
              <span class="field-label">${f.label}</span>
              <label class="switch">
                <input id="tgl_${f.key}" type="checkbox" ${values[f.key] ? 'checked' : ''} />
                <span class="switch-track"></span>
              </label>
            </div>
            ${f.hint ? `<div class="field-note">${f.hint}</div>` : ''}
          </div>
        `;
      }

      const chips = (Number(f.max) >= 500000)
        ? `<div class="amt-chips">${[[50000, '50k'], [100000, '1L'], [500000, '5L'], [1000000, '10L'], [5000000, '50L']]
            .filter(([v]) => v <= Number(f.max))
            .map(([v, l]) => `<button type="button" class="amt-chip" data-chip="${f.key}" data-val="${v}">${l}</button>`).join('')}</div>`
        : '';

      return `
        <div class="field-block">
          ${label}
            <input id="num_${f.key}" class="num-input" type="number" min="${f.min}" max="${f.max}" step="${f.step}" value="${values[f.key]}" />
          </div>
          <input id="inp_${f.key}" type="range" min="${f.min}" max="${f.max}" step="${f.step}" value="${values[f.key]}" />
          ${chips}
          ${f.hint ? `<div class="field-note">${f.hint}</div>` : ''}
        </div>
      `;
    }

    const basicFields = (tool.fields || []).filter((f) => !f.advanced).map(buildField).join('');
    const advancedFields = (tool.fields || []).filter((f) => f.advanced).map(buildField).join('');
    const advancedHTML = advancedFields ? `
      <details class="advanced-box">
        <summary>Advanced options</summary>
        ${advancedFields}
      </details>
    ` : '';
    const fieldsHTML = basicFields + advancedHTML;

    // tool se juda Learn article dhoondo
    const learnContent = window.FHLearnContent || { articles: [], categories: [] };
    const allArticles = learnContent.articles || [];

    function articlesForTool(tl) {
      const picked = [];
      const push = (a) => { if (a && !picked.some((x) => x.id === a.id)) picked.push(a); };

      // 1) seedha same id
      push(allArticles.filter((a) => a.id === tl.id)[0]);

      // 2) jis article ka main tool yahi hai (sabse relevant)
      allArticles.forEach((a) => {
        if (a.numbers && a.numbers.toolId === tl.id) push(a);
      });

      // 3) related articles
      allArticles.forEach((a) => {
        if (Array.isArray(a.related) && a.related.indexOf(tl.id) >= 0) push(a);
      });

      // 3) Learn category jisme ye tool hai
      if (picked.length < 2) {
        const cat = (learnContent.categories || []).filter((c) => Array.isArray(c.tools) && c.tools.indexOf(tl.id) >= 0)[0];
        if (cat) {
          allArticles.filter((a) => a.category === cat.id).forEach((a) => { if (picked.length < 2) push(a); });
        }
      }

      return picked.slice(0, 2);
    }

    const learnArticles = articlesForTool(tool);
    const learnHTML = learnArticles.length ? `
      <div class="calc-card">
        <div class="section-label" style="margin-bottom:10px;">Learn about this</div>
        ${learnArticles.map((a) => `
          <button type="button" class="learn-row" data-article="${a.id}">
            <span class="learn-row-main">
              <span class="learn-row-title">${a.title}</span>
              <span class="learn-row-sub">${a.oneLine || a.instrument || ''}</span>
            </span>
            <span class="learn-row-arrow">›</span>
          </button>
        `).join('')}
      </div>
    ` : '';

    const sameCat = (window.FHRegistry || []).filter((t) => t.id !== tool.id && t.category === tool.category);
    const others = (window.FHRegistry || []).filter((t) => t.id !== tool.id && t.category !== tool.category);
    const related = [...sameCat, ...others].slice(0, 4);
    const relatedHTML = related.length ? `
      <div class="calc-card">
        <div class="section-label" style="margin-bottom:10px;">Related Tools</div>
        <div class="tools-grid">
          ${related.map((t) => `
            <button type="button" class="tool-tile" data-related-id="${t.id}" style="--tile-bg:${t.tileBg || '#e8f3ee'};--tile-fg:${t.tileFg || '#10b981'};">
              <div class="tool-tile-box">${t.iconSVG}</div>
              <span class="tool-tile-name">${t.shortLabel || t.name}</span>
            </button>
          `).join('')}
        </div>
      </div>
    ` : '';

    container.innerHTML = `
      <div class="calc-card">
        <div class="calc-header">
          <div class="calc-title-group">
            <button type="button" id="backBtn" class="back-btn" aria-label="Back to tools">${CHEVRON_LEFT_SVG}</button>
            <h2 class="calc-title">${tool.name}</h2>
          </div>
          <button type="button" id="favBtn" class="fav-btn ${isFavourite ? 'active' : ''}" aria-label="Favourite">
            ${isFavourite ? STAR_FILLED_SVG : STAR_SVG}
          </button>
        </div>

        ${modesHTML}
        ${presetsHTML}
        ${fieldsHTML}
      </div>

      <div class="calc-card" id="resultCard"></div>
      ${learnHTML}
      ${relatedHTML}
    `;

    container.querySelectorAll('[data-article]').forEach((el) => {
      el.addEventListener('click', () => {
        if (typeof onOpenArticle === 'function') onOpenArticle(el.dataset.article);
      });
    });

    // amount chips
    container.querySelectorAll('[data-chip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.chip;
        const val = btn.dataset.val;
        const num = container.querySelector('#num_' + key);
        const rng = container.querySelector('#inp_' + key);
        if (num) { num.value = val; num.dispatchEvent(new Event('input', { bubbles: true })); }
        if (rng) { rng.value = val; rng.dispatchEvent(new Event('input', { bubbles: true })); }
      });
    });

    const resultCard = container.querySelector('#resultCard');
    let lastOut = null;
    let lastYearly = null;

    function updateResult() {
      let out;
      try {
        out = tool.calc(values);
      } catch (e) {
        // adhoora ya invalid input - purana result hi dikhne do, crash nahi
        return;
      }
      if (!out) return;
      lastOut = out;
      const metricsHTML = (out.metrics || []).map((m) => `
        <div class="metric-item">
          <div class="metric-label">${m.label}</div>
          <div class="metric-val">${m.value}</div>
        </div>
      `).join('');

      const yearlyRows = buildYearly(tool, values);
      lastYearly = yearlyRows;

      resultCard.innerHTML = `
        <div class="hero-box">
          <div class="hero-label">${out.heroLabel || 'Result'}</div>
          <div class="hero-value">${out.heroValue}</div>
        </div>
        ${metricsHTML ? `<div class="metrics-grid">${metricsHTML}</div>` : ''}
        ${out.chartHTML ? `<div class="chart-wrap">${out.chartHTML}</div>` : ''}
        ${yearlyTableHTML(yearlyRows)}
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <button type="button" id="copySummaryBtn" class="copy-btn">${COPY_SVG}<span>Copy Text</span></button>
          <button type="button" id="shareImgBtn" class="secondary-btn" style="display:inline-flex;align-items:center;justify-content:center;gap:6px;">${SHARE_SVG}<span>Share Image</span></button>
        </div>
        ${tool.planner ? `<button type="button" id="savePlanBtn" class="secondary-btn full-width" style="margin-top:8px;">Save to Planner</button>` : ''}
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px;">
          <button type="button" id="csvBtn" class="secondary-btn">Save as CSV</button>
          ${typeof onOpenCompare === 'function' ? '<button type="button" id="cmpBtn" class="secondary-btn">Compare</button>' : ''}
        </div>
        <div id="offerSlot"></div>
      `;

      const savePlanBtn = resultCard.querySelector('#savePlanBtn');
      if (savePlanBtn && typeof onSavePlan === 'function') {
        savePlanBtn.addEventListener('click', () => onSavePlan(tool, lastOut, values));
      }

      const offerSlot = resultCard.querySelector('#offerSlot');
      if (offerSlot && false && window.FHUIOffer) {
    /* offer removed */
      }

      const cmpBtn = resultCard.querySelector('#cmpBtn');
      if (cmpBtn && typeof onOpenCompare === 'function') cmpBtn.addEventListener('click', onOpenCompare);

      const yearlyCsvBtn = resultCard.querySelector('#yearlyCsv');
      if (yearlyCsvBtn) {
        yearlyCsvBtn.addEventListener('click', async () => {
          const rows = [['Year', 'Invested', 'Interest', 'Balance']];
          (lastYearly || []).forEach((x) => rows.push([x.year, Math.round(x.invested), Math.round(x.interest), Math.round(x.balance)]));
          const csv = rows.map((r) => r.join(',')).join('\n');
          try {
            await navigator.clipboard.writeText(csv);
            if (typeof onNotify === 'function') onNotify('Yearly table copied');
          } catch (e) {
            if (typeof onNotify === 'function') onNotify('Copy not supported here');
          }
        });
      }

      const csvBtn = resultCard.querySelector('#csvBtn');
      if (csvBtn) {
        csvBtn.addEventListener('click', async () => {
          const rows = [
            ['HISU — Paisa ka Pooraa Hisaab'],
            ['Offline Indian money app · hisu.app'],
            [],
            ['Calculator', tool.name || ''],
            ['Category', tool.category || ''],
            ['Date', new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })],
            []
          ];

          rows.push(['INPUT', 'VALUE']);
          const seenLabels = {};
          container.querySelectorAll('.field-block, .form-field').forEach((f) => {
            const labelEl = f.querySelector('.field-label, label span, span');
            const label = labelEl ? labelEl.textContent.trim() : '';
            if (!label || seenLabels[label]) return;

            const input = f.querySelector('input.num-input, select, input[type="checkbox"]');
            const locked = f.querySelector('.locked-value');

            let v = '';
            if (input) {
              if (input.type === 'checkbox') v = input.checked ? 'Yes' : 'No';
              else v = input.value;
            } else if (locked) {
              v = locked.textContent.trim();
            }
            if (v === '' || v === undefined) return;
            seenLabels[label] = true;
            rows.push([label, v]);
          });

          rows.push([]);
          rows.push(['OUTPUT', 'VALUE']);
          rows.push([out.heroLabel || 'Result', out.heroValue || '']);
          (out.metrics || []).forEach((m) => rows.push([m.label, m.value]));

          if (lastYearly && lastYearly.length) {
            rows.push([]);
            rows.push(['YEARLY TABLE']);
            rows.push(['Year', 'Invested', 'Interest', 'Balance']);
            lastYearly.forEach((x) => rows.push([x.year, Math.round(x.invested), Math.round(x.interest), Math.round(x.balance)]));
          }

          rows.push([]);
          rows.push(['Generated by HISU — Paisa ka Pooraa Hisaab']);
          rows.push(['Offline · No login · No ads · hisu.app']);
          rows.push(['Estimates for planning only, not financial advice.']);

          const esc = (s) => '"' + String(s === undefined || s === null ? '' : s).replace(/"/g, '""') + '"';
          const csv = rows.map((r) => r.map(esc).join(',')).join('\n');
          const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
          const name = 'hisu-' + tool.id + '-' + new Date().toISOString().slice(0, 10) + '.csv';
          const res = window.FHSaveFile
            ? await window.FHSaveFile.save(name, blob)
            : (function () { const u = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = u; a.download = name; a.click(); URL.revokeObjectURL(u); return { ok: true }; })();
          if (typeof onNotify === 'function') {
            onNotify(res && res.ok ? (res.where === 'documents' ? 'CSV saved in Documents/HISU' : 'CSV downloaded') : 'CSV could not be saved');
          }
        });
      }

      const copyBtn = resultCard.querySelector('#copySummaryBtn');
      if (copyBtn) {
        copyBtn.addEventListener('click', () => onCopy(lastOut.copyText || ''));
      }

      const shareBtn = resultCard.querySelector('#shareImgBtn');
      if (shareBtn) {
        shareBtn.addEventListener('click', async () => {
          const blob = await buildResultImageBlob(tool, lastOut, values);
          if (!blob) return;
          const file = new File([blob], `hisu-${tool.id}.png`, { type: 'image/png' });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            try {
              await navigator.share({ files: [file], title: `${tool.name} — HISU` });
              return;
            } catch {}
          }
          const name = 'hisu-' + tool.id + '.png';
          const res = window.FHSaveFile
            ? await window.FHSaveFile.shareFile(name, blob, 'image/png', tool.name + ' — HISU')
            : (function () { const u = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = u; a.download = name; a.click(); URL.revokeObjectURL(u); return { ok: true }; })();
          if (typeof onNotify === 'function') {
            if (res && res.cancelled) return;
            onNotify(res && res.ok ? (res.where === 'documents' ? 'Image saved in Documents/HISU' : 'Result image ready') : 'Image could not be saved');
          }
        });
      }
    }

    container.querySelector('#backBtn').addEventListener('click', onBack);

    const favBtn = container.querySelector('#favBtn');
    if (favBtn && typeof onToggleFavourite === 'function') {
      favBtn.addEventListener('click', () => {
        const now = onToggleFavourite(tool.id);
        favBtn.classList.toggle('active', !!now);
        favBtn.innerHTML = now ? STAR_FILLED_SVG : STAR_SVG;
      });
    }

    container.querySelectorAll('[data-related-id]').forEach((el) => {
      el.addEventListener('click', () => {
        if (typeof onOpenTool === 'function') onOpenTool(el.dataset.relatedId);
      });
    });

    (tool.fields || []).forEach((f) => {
      if (f.locked) return;

      if (f.type === 'select') {
        const sel = container.querySelector(`#sel_${f.key}`);
        if (sel) sel.addEventListener('change', () => {
          const raw = sel.value;
          values[f.key] = (raw === 'true') ? true : (raw === 'false' ? false : (isNaN(Number(raw)) ? raw : Number(raw)));
          updateResult();
        });
        return;
      }

      if (f.type === 'toggle') {
        const tgl = container.querySelector(`#tgl_${f.key}`);
        if (tgl) tgl.addEventListener('change', () => {
          values[f.key] = tgl.checked;
          updateResult();
        });
        return;
      }

      const range = container.querySelector(`#inp_${f.key}`);
      const num = container.querySelector(`#num_${f.key}`);
      if (!range || !num) return;

      range.addEventListener('input', () => {
        values[f.key] = Number(range.value);
        num.value = range.value;
        updateResult();
      });

      num.addEventListener('input', () => {
        const val = Number(num.value);
        if (!Number.isNaN(val)) {
          values[f.key] = val;
          range.value = val;
          updateResult();
        }
      });
    });

    container.querySelectorAll('[data-preset-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = tool.presets[Number(btn.dataset.presetIdx)];
        if (!preset || !preset.values) return;
        Object.keys(preset.values).forEach((k) => {
          values[k] = preset.values[k];
          const range = container.querySelector(`#inp_${k}`);
          const num = container.querySelector(`#num_${k}`);
          if (range) range.value = preset.values[k];
          if (num) num.value = preset.values[k];
        });
        updateResult();
      });
    });

    container.querySelectorAll('#modeToggle button').forEach((btn) => {
      btn.addEventListener('click', () => {
        container.querySelectorAll('#modeToggle button').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        values.mode = btn.dataset.mode;
        updateResult();
      });
    });

    updateResult();
  }

  return { render };
})();