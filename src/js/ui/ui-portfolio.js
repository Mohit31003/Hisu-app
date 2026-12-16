/* js/ui-portfolio.js — portfolio page: hero, donut, groups, sort, cards */
window.FHUIProfolio = (() => {
  const BACK = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`;
  const money = (v) => window.FHFormat.money(v);

  function fmtDate(d) {
    try { return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); }
    catch (e) { return String(d); }
  }

  function daysSince(iso) {
    if (!iso) return null;
    const d = new Date(iso + 'T00:00:00');
    if (isNaN(d.getTime())) return null;
    const today = new Date();
    const a = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const b = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    return Math.round((b - a) / 86400000);
  }

  function catOf(type) {
    const cats = window.FHInstrumentCategories || [];
    return cats.filter((c) => c.id === type.category)[0] || { id: 'other', label: 'Other', color: '#64748b', soft: '#eef1f6' };
  }

  function donut(parts, size) {
    const total = parts.reduce((s, p) => s + p.value, 0) || 1;
    const r = size / 2 - 9;
    const c = 2 * Math.PI * r;
    let offset = 0;
    const arcs = parts.map((p) => {
      const len = (p.value / total) * c;
      const seg = `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${p.color}" stroke-width="14"
        stroke-dasharray="${len.toFixed(2)} ${(c - len).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" stroke-linecap="butt"></circle>`;
      offset += len;
      return seg;
    }).join('');
    return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="transform:rotate(-90deg)">${arcs}</svg>`;
  }

  function render(container, opts) {
    const { onBack, onAddHolding, onEditHolding, onNotify } = opts;
    let sortBy = 'value';
    let filterCat = null;
    let query = '';

    function paint() {
      const holdings = window.FHStore.instruments();
      const goals = window.FHStore.goals();
      const loans = window.FHStore.liabilities();
      const sum = window.FHInstruments.summary(holdings);
      const xirr = window.FHInstruments.portfolioXirr(holdings);
      const cats = window.FHInstrumentCategories || [];

      // category-wise totals
      const byCat = {};
      sum.rows.forEach((r) => {
        const c = catOf(r.type);
        byCat[c.id] = byCat[c.id] || { cat: c, value: 0, count: 0 };
        byCat[c.id].value += r.currentValue;
        byCat[c.id].count += 1;
      });
      const parts = Object.keys(byCat).map((k) => ({ id: k, label: byCat[k].cat.label, color: byCat[k].cat.color, value: byCat[k].value }));

      // rows with meta
      let rows = sum.rows.map((r, i) => {
        const inst = holdings[i];
        const cat = catOf(r.type);
        const years = inst.startDate ? (Date.now() - new Date(inst.startDate + 'T00:00:00').getTime()) / (365.25 * 86400000) : null;
        const cagr = window.FHInstruments.cagr(r.invested, r.currentValue, inst.startDate);
        const linkedGoals = goals.filter((g) => (g.links || []).some((l) => l.holdingId === inst.id))
          .map((g) => g.name + ' (' + ((g.links || []).filter((l) => l.holdingId === inst.id)[0].pct) + '%)');
        const linkedLoan = loans.filter((l) => l.linkedHoldingId === inst.id)[0];
        return { r, inst, cat, cagr, years, linkedGoals, linkedLoan };
      });

      // filter + search
      if (filterCat) rows = rows.filter((x) => x.cat.id === filterCat);
      if (query) {
        const q = query.toLowerCase();
        rows = rows.filter((x) => (x.r.label || '').toLowerCase().includes(q));
      }

      // sort
      if (sortBy === 'gain') rows.sort((a, b) => (b.r.gain || 0) - (a.r.gain || 0));
      else if (sortBy === 'maturity') rows.sort((a, b) => {
        const am = a.r.maturityDate ? a.r.maturityDate.getTime() : Infinity;
        const bm = b.r.maturityDate ? b.r.maturityDate.getTime() : Infinity;
        return am - bm;
      });
      else rows.sort((a, b) => b.r.currentValue - a.r.currentValue);

      // best / worst
      const withGain = sum.rows.filter((r) => r.invested > 0);
      const best = withGain.slice().sort((a, b) => (b.gain / b.invested) - (a.gain / a.invested))[0];
      const worst = withGain.slice().sort((a, b) => (a.gain / a.invested) - (b.gain / b.invested))[0];

      // stale prices
      const stale = holdings.filter((h) => {
        if (h.type !== 'stock' && h.type !== 'etf' && h.type !== 'mutual-fund') return false;
        const d = daysSince(h.priceAsOf);
        return d !== null && d >= 3;
      });

      const groups = {};
      rows.forEach((x) => {
        groups[x.cat.id] = groups[x.cat.id] || { cat: x.cat, items: [] };
        groups[x.cat.id].items.push(x);
      });
      const groupOrder = cats.map((c) => c.id).filter((id) => groups[id]);

      container.innerHTML = `
        <div class="calc-card">
          <div class="calc-header">
            <div class="calc-title-group">
              <button type="button" id="pfBack" class="back-btn" aria-label="Back">${BACK}</button>
              <h2 class="calc-title">Portfolio</h2>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px;">
            <button type="button" id="pfAdd" class="secondary-btn">Add holding</button>
            <button type="button" id="pfCsv" class="secondary-btn">Import CSV</button>
          </div>
          <input id="pfFile" type="file" accept=".csv,text/csv" style="display:none;" />

          ${holdings.length ? `
            <div class="pf-hero">
              <div class="pf-label">Portfolio value</div>
              <div class="pf-value">${money(sum.currentValue)}</div>
              <div class="pf-row">Invested ${money(sum.invested)} · ${sum.gain >= 0 ? '+' : ''}${money(sum.gain)} (${sum.gainPct.toFixed(1)}%)</div>
              ${xirr !== null ? `<div class="pf-xirr">${xirr.toFixed(1)}% XIRR per year</div>` : ''}

              <div class="pf-donut-wrap">
                ${donut(parts, 96)}
                <div class="pf-legend-list">
                  ${parts.map((p) => `
                    <button type="button" class="pf-legend-item ${filterCat === p.id ? 'on' : ''}" data-filter="${p.id}">
                      <span class="dot" style="background:${p.color}"></span>
                      <span class="name">${p.label}</span>
                      <span class="pct">${Math.round(p.value / (sum.currentValue || 1) * 100)}%</span>
                    </button>
                  `).join('')}
                </div>
              </div>
            </div>

            ${stale.length ? `
              <div class="pf-warn">
                ${stale.length} market holding${stale.length === 1 ? ' has a price' : 's have prices'} older than 3 days — tap Edit on the card to update.
              </div>
            ` : ''}

            ${(best && worst && best !== worst) ? `
              <div class="pf-best">
                <span>Best ${best.label} +${((best.gain / best.invested) * 100).toFixed(1)}%</span>
                <span>Worst ${worst.label} ${((worst.gain / worst.invested) * 100).toFixed(1)}%</span>
              </div>
            ` : ''}

            <div class="pf-tools">
              <input id="pfSearch" class="search-input" type="search" placeholder="Search holdings" value="${query}" />
            </div>
            <div class="pf-sort">
              <button type="button" class="sort-chip ${sortBy === 'value' ? 'on' : ''}" data-sort="value">Value</button>
              <button type="button" class="sort-chip ${sortBy === 'gain' ? 'on' : ''}" data-sort="gain">Gain</button>
              <button type="button" class="sort-chip ${sortBy === 'maturity' ? 'on' : ''}" data-sort="maturity">Maturity</button>
              ${filterCat ? `<button type="button" class="sort-chip on" data-clear="1">${(cats.filter((c) => c.id === filterCat)[0] || {}).label} ✕</button>` : ''}
            </div>

            ${groupOrder.map((id) => `
              <div class="pf-group">
                <div class="pf-group-head" style="color:${groups[id].cat.color}">
                  ${groups[id].cat.label} · ${groups[id].items.length}
                </div>
                ${groups[id].items.map(card).join('')}
              </div>
            `).join('')}

            <button type="button" id="pfExport" class="secondary-btn full-width" style="margin-top:10px;">Export portfolio CSV</button>
          ` : `
            <div class="empty-state">
              <div class="empty-title">No holdings yet</div>
              <div class="empty-text">Add an FD, a stock or the cash in your bank — the portfolio builds itself.</div>
            </div>
          `}
        </div>
      `;

      wire();
    }

    function card(x) {
      const { r, inst, cat, cagr, linkedGoals, linkedLoan } = x;
      const gainPct = r.invested > 0 ? (r.gain / r.invested) * 100 : 0;
      const isMarket = r.type.kind === 'market';
      const staleDays = isMarket ? daysSince(inst.priceAsOf) : null;

      let context = '';
      if (r.type.kind === 'payout') context = 'interest received ' + money(r.payoutReceived || 0);
      else if (r.type.kind === 'market') context = 'price as of ' + (inst.priceAsOf || '—');
      else if (r.type.kind === 'manual') context = 'manual value';
      else if (r.type.kind === 'cash') context = 'cash';
      else if (r.matured) context = 'matured ' + fmtDate(r.maturityDate);
      else if (r.maturityDate) context = 'matures ' + fmtDate(r.maturityDate) + ' · ' + r.daysLeft + 'd';

      return `
        <div class="pf-card" data-open="${inst.id}">
          <div class="pf-card-top">
            <div class="pf-card-title">
              <span class="pf-dot" style="background:${cat.color}"></span>
              ${r.label}
            </div>
            <div class="pf-card-actions">
              <button type="button" class="inst-btn" data-edit="${inst.id}">Edit</button>
              <button type="button" class="inst-del" data-del="${inst.id}" aria-label="Delete">✕</button>
            </div>
          </div>

          <div class="pf-card-value">${money(r.currentValue)}</div>
          <div class="pf-card-line">
            ${r.type.kind === 'market'
              ? r.qty + ' × ' + money(r.currentPrice) + ' · avg ' + money(r.avgPrice)
              : 'invested ' + money(r.invested)}
          </div>

          <div class="pf-card-meta">
            <span class="${r.gain >= 0 ? 'up' : 'down'}">${r.gain >= 0 ? '+' : ''}${money(r.gain)} (${gainPct.toFixed(1)}%)</span>
            ${cagr !== null ? `<span class="sep">·</span><span>${cagr.toFixed(1)}% p.a.</span>` : ''}
            ${context ? `<span class="sep">·</span><span class="muted">${context}</span>` : ''}
          </div>

          ${staleDays !== null && staleDays >= 3 ? `<div class="pf-stale">Price ${staleDays} days old — tap Edit to update</div>` : ''}

          ${linkedGoals.length ? `<div class="alloc-tag">Linked to: ${linkedGoals.join(' · ')}</div>` : ''}
          ${linkedLoan ? `<div class="alloc-tag muted">Equity ${money(r.currentValue - (Number(linkedLoan.outstanding) || 0))} (value − ${linkedLoan.name})</div>` : ''}
        </div>
      `;
    }

    function wire() {
      const back = container.querySelector('#pfBack');
      if (back) back.addEventListener('click', onBack);

      const add = container.querySelector('#pfAdd');
      if (add) add.addEventListener('click', onAddHolding);

      const csvBtn = container.querySelector('#pfCsv');
      const file = container.querySelector('#pfFile');
      if (csvBtn && file) {
        csvBtn.addEventListener('click', () => file.click());
        file.addEventListener('change', () => {
          const f = file.files && file.files[0];
          if (!f) return;
          const reader = new FileReader();
          reader.onload = () => {
            const n = window.FHMarket.importCsv(String(reader.result || ''));
            if (onNotify) onNotify(n ? n + ' holdings imported' : 'No rows found');
            paint();
          };
          reader.readAsText(f);
        });
      }

      container.querySelectorAll('[data-filter]').forEach((el) => {
        el.addEventListener('click', () => {
          filterCat = filterCat === el.dataset.filter ? null : el.dataset.filter;
          paint();
        });
      });

      container.querySelectorAll('[data-sort]').forEach((el) => {
        el.addEventListener('click', () => { sortBy = el.dataset.sort; paint(); });
      });

      const clear = container.querySelector('[data-clear]');
      if (clear) clear.addEventListener('click', () => { filterCat = null; paint(); });

      const search = container.querySelector('#pfSearch');
      if (search) {
        search.addEventListener('input', () => {
          query = search.value;
          paint();
          const s2 = container.querySelector('#pfSearch');
          if (s2) { s2.focus(); s2.setSelectionRange(query.length, query.length); }
        });
      }

      container.querySelectorAll('[data-edit]').forEach((el) => {
        el.addEventListener('click', (e) => { e.stopPropagation(); onEditHolding(el.dataset.edit); });
      });

      container.querySelectorAll('[data-del]').forEach((el) => {
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          window.FHStore.deleteInstrument(el.dataset.del);
          if (onNotify) onNotify('Holding deleted');
          paint();
        });
      });

      const exp = container.querySelector('#pfExport');
      if (exp) exp.addEventListener('click', () => exportCsv(onNotify));
    }

    async function exportCsv(onNotify) {
      const holdings = window.FHStore.instruments();
      const rows = [['Name', 'Type', 'Invested', 'Current value', 'Gain', 'Gain %']];
      holdings.forEach((h) => {
        const r = window.FHInstruments.compute(h);
        const pct = r.invested > 0 ? (r.gain / r.invested) * 100 : 0;
        rows.push([r.label, r.type.label, Math.round(r.invested), Math.round(r.currentValue), Math.round(r.gain), pct.toFixed(2)]);
      });
      const esc = (s) => '"' + String(s === undefined || s === null ? '' : s).replace(/"/g, '""') + '"';
      const csv = rows.map((r) => r.map(esc).join(',')).join('\n');
      const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
      const name = 'hisu-portfolio-' + new Date().toISOString().slice(0, 10) + '.csv';

      if (window.FHSaveFile) {
        const res = await window.FHSaveFile.save(name, blob);
        if (typeof onNotify === 'function') {
          if (res && res.ok) {
            onNotify(res.where === 'documents' ? 'Portfolio saved in Documents/HISU' :
              (res.where === 'share' ? 'Portfolio ready — choose where to save' : 'Portfolio downloaded'));
          } else {
            onNotify('Portfolio could not be saved');
          }
        }
        return;
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      a.click();
      URL.revokeObjectURL(url);
    }

    paint();
  }

  return { render };
})();
