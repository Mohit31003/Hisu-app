/* js/ui-goals.js */
window.FHUIGoals = (() => {
  const BACK = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`;
  const money = (v) => window.FHFormat.money(v);

  function fmtDate(d) {
    try { return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); }
    catch (e) { return String(d); }
  }

  function monthsLabel(n) {
    if (n <= 0) return 'date reached';
    if (n < 12) return n + ' month' + (n === 1 ? '' : 's') + ' left';
    const y = Math.floor(n / 12);
    const m = n % 12;
    return y + ' year' + (y === 1 ? '' : 's') + (m ? ' ' + m + ' mo' : '') + ' left';
  }

  /* ---------------- list ---------------- */
  function render(container, opts) {
    const { onBack, onAddGoal, onEditGoal, onDeleteGoal, onNotify, onOpenPlan } = opts;
    const goals = window.FHStore.goals();
    const holdings = window.FHStore.instruments();
    const rows = goals.map((g) => window.FHGoals.compute(g, holdings));
    const budget = window.FHBudget ? window.FHBudget.totals() : null;
    const surplus = budget ? Math.max(0, budget.savings) : 0;

    const cards = rows.map((r) => `
      <div class="goal-card">
        <div class="goal-top">
          <div>
            <div class="goal-title">${r.goal.name}</div>
            <div class="goal-sub">${r.type.label}${r.targetDate ? ' · by ' + fmtDate(r.targetDate) : ''}</div>
          </div>
          <div class="inst-actions">
            <button type="button" class="inst-btn" data-edit-goal="${r.goal.id}">Edit</button>
            <button type="button" class="inst-del" data-del-goal="${r.goal.id}" aria-label="Delete">✕</button>
          </div>
        </div>

        <div class="goal-amounts">
          <strong>${money(r.saved)}</strong> of ${money(r.target)}
          <span class="goal-pct">${r.progress.toFixed(0)}%</span>
        </div>
        <div class="goal-progress"><span style="width:${r.progress.toFixed(1)}%"></span></div>

        ${r.done
          ? `<div class="goal-foot done">Goal reached — well done.</div>`
          : `<div class="goal-foot">${monthsLabel(r.monthsLeft)} · save about <strong>${money(r.monthly)}/month</strong>${r.monthsLeft ? ' at ' + r.ret.toFixed(1) + '% from linked holdings' : ''}</div>
             ${budget && r.monthly > 0 ? `<div class="goal-afford ${r.monthly > surplus ? 'short' : 'ok'}">
                ${r.monthly > surplus
                  ? 'Budget surplus ' + money(surplus) + ' → short by ' + money(r.monthly - surplus) + ' / month'
                  : 'Fits your budget surplus of ' + money(surplus)}
             </div>` : ''}`}
      </div>
    `).join('');

    container.innerHTML = `
      <div class="calc-card">
        <div class="calc-header">
          <div class="calc-title-group">
            <button type="button" id="goalsBack" class="back-btn" aria-label="Back">${BACK}</button>
            <h2 class="calc-title">Goals</h2>
          </div>
        </div>

        <button type="button" id="addGoal" class="secondary-btn full-width" style="margin-bottom:12px;">Add goal</button>

        ${goals.length ? cards : `
          <div class="empty-state">
            <div class="empty-title">No goals yet</div>
            <div class="empty-text">Add a goal like your child's education or retirement, and link the holdings you are saving in.</div>
          </div>
        `}


        ${(function () {
          const plans = window.FHStore.plans();
          if (!plans.length) return '';
          return `
            <div class="section-label" style="margin-top:18px;">Saved plans (from tools)</div>
            ${plans.map((pl) => `
              <div class="plan-card">
                <div class="plan-top">
                  <div>
                    <div class="plan-title">${pl.title}</div>
                    <div class="plan-sub">Updated ${pl.updatedOn || '—'}</div>
                  </div>
                  <button type="button" class="plan-del" data-del-plan="${pl.id}" aria-label="Delete plan">✕</button>
                </div>
                <div class="plan-metric">${pl.heroLabel || 'Result'}: <strong>${pl.heroValue || '—'}</strong></div>
                <div class="plan-actions">
                  <button type="button" class="secondary-btn plan-open" data-open-plan="${pl.id}">Open</button>
                </div>
              </div>
            `).join('')}
          `;
        })()}
      </div>
    `;

    container.querySelector('#goalsBack').addEventListener('click', onBack);
    container.querySelector('#addGoal').addEventListener('click', onAddGoal);
    container.querySelectorAll('[data-edit-goal]').forEach((el) => {
      el.addEventListener('click', () => onEditGoal(el.dataset.editGoal));
    });
    container.querySelectorAll('[data-del-plan]').forEach((el) => {
      el.addEventListener('click', () => {
        window.FHStore.deletePlan(el.dataset.delPlan);
        if (onNotify) onNotify('Plan deleted');
        render(container, opts);
      });
    });

    container.querySelectorAll('[data-open-plan]').forEach((el) => {
      el.addEventListener('click', () => {
        const plan = window.FHStore.plans().find((p) => p.id === el.dataset.openPlan);
        if (plan && onOpenPlan) onOpenPlan(plan);
      });
    });

    container.querySelectorAll('[data-del-goal]').forEach((el) => {
      el.addEventListener('click', () => {
        window.FHStore.deleteGoal(el.dataset.delGoal);
        if (onNotify) onNotify('Goal deleted');
        render(container, opts);
      });
    });
  }

  /* ---------------- form ---------------- */
  function form(container, opts) {
    const { id, onSave, onCancel, onNotify } = opts;
    const types = window.FHGoals.TYPES;
    const holdings = window.FHStore.instruments();
    const existing = id ? window.FHStore.getGoal(id) : null;
    const val = (k, f) => (existing && existing[k] !== undefined && existing[k] !== null ? existing[k] : f);
    const links = existing && existing.links ? existing.links.slice() : [];

    const today = new Date();
    const defaultDate = new Date(today.getFullYear() + 10, today.getMonth(), 1).toISOString().slice(0, 10);

    container.innerHTML = `
      <div class="calc-card">
        <div class="calc-header">
          <div class="calc-title-group">
            <button type="button" id="goalBack" class="back-btn" aria-label="Back">${BACK}</button>
            <h2 class="calc-title">${existing ? 'Edit goal' : 'Add goal'}</h2>
          </div>
        </div>

        <div class="form-grid">
          <label class="form-field">
            <span>Goal name</span>
            <input id="gName" type="text" value="${val('name', '')}" placeholder="e.g. Daughter's education" />
          </label>

          <label class="form-field">
            <span>Type</span>
            <select id="gType">
              ${types.map((t) => `<option value="${t.id}" ${t.id === val('type', 'custom') ? 'selected' : ''}>${t.label}</option>`).join('')}
            </select>
          </label>

          <label class="form-field">
            <span>Target amount (₹)</span>
            <input id="gTarget" type="number" inputmode="numeric" value="${val('targetAmount', '')}" placeholder="e.g. 2500000" />
          </label>

          <label class="form-field">
            <span>Target date</span>
            <input id="gDate" type="date" value="${val('targetDate', defaultDate)}" />
          </label>

          <label class="form-field">
            <span>Already saved, not in holdings (₹)</span>
            <input id="gManual" type="number" inputmode="numeric" value="${val('manualSaved', '')}" placeholder="optional" />
          </label>
        </div>

        <div class="section-label" style="margin-top:16px;">Link holdings</div>
        <div id="linkList">
          ${holdings.length ? holdings.map((h) => {
            const r = window.FHInstruments.compute(h);
            const link = links.filter((l) => l.holdingId === h.id)[0];
            const available = window.FHGoals.availableFor(window.FHStore.goals(), h.id, existing ? existing.id : null);
            const isLinked = !!link;
            const canUse = available > 0 || isLinked;
            return `
              <div class="link-row ${canUse ? '' : 'link-full'}">
                <label class="link-check">
                  <input type="checkbox" data-link="${h.id}" ${isLinked ? 'checked' : ''} ${canUse ? '' : 'disabled'} />
                  <span>${r.label}
                    <span class="link-sub">${money(r.currentValue)} · ${available}% free${canUse ? '' : ' (fully used)'}</span>
                  </span>
                </label>
                <div class="link-pct">
                  <input type="number" min="0" max="${Math.max(available, isLinked ? link.pct : 0)}" step="5"
                         data-pct="${h.id}" data-avail="${available}"
                         value="${link ? link.pct : Math.min(100, available)}" ${canUse ? '' : 'disabled'} />
                  <span>%</span>
                </div>
              </div>
            `;
          }).join('') : `<div class="rate-note">No holdings yet. You can still add the goal and link holdings later.</div>`}
        </div>

        <button type="button" id="goalSave" class="secondary-btn full-width" style="margin-top:14px;">${existing ? 'Update goal' : 'Save goal'}</button>
        <div class="rate-note">One holding can be split across goals with the % field, so the same money is not counted twice.</div>
      </div>
    `;

    container.querySelector('#goalBack').addEventListener('click', onCancel);

    container.querySelector('#goalSave').addEventListener('click', () => {
      const name = (container.querySelector('#gName').value || '').trim();
      const targetAmount = Number(container.querySelector('#gTarget').value) || 0;
      if (!name) { if (onNotify) onNotify('Give the goal a name'); return; }
      if (targetAmount <= 0) { if (onNotify) onNotify('Enter the target amount'); return; }

      const newLinks = [];
      let clamped = false;
      container.querySelectorAll('[data-link]').forEach((cb) => {
        if (!cb.checked) return;
        const hid = cb.dataset.link;
        const pctInput = container.querySelector('[data-pct="' + hid + '"]');
        const avail = Number(pctInput ? pctInput.dataset.avail : 100) || 0;
        let pct = Math.max(0, Math.min(100, Number(pctInput ? pctInput.value : 100) || 0));
        if (avail > 0 && pct > avail) { pct = avail; clamped = true; }
        newLinks.push({ holdingId: hid, pct });
      });
      if (clamped && onNotify) onNotify('Adjusted to the free % of that holding');

      const goal = {
        id: existing ? existing.id : 'goal-' + Date.now(),
        name,
        type: container.querySelector('#gType').value,
        targetAmount,
        targetDate: container.querySelector('#gDate').value,
        manualSaved: Number(container.querySelector('#gManual').value) || 0,
        links: newLinks
      };

      window.FHStore.saveGoal(goal);

      // allocation check
      const usage = window.FHGoals.allocationUsage(window.FHStore.goals());
      const over = Object.keys(usage).filter((k) => usage[k] > 100);

      onSave(goal, over.length ? 'Saved — a holding is allocated over 100%' : 'Goal saved');
    });
  }

  return { render, form };
})();
