/* js/ui-numbers-form.js — Budget: 4 accordions, auto sections alag */
window.FHUINumbersForm = (() => {
  const BACK = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`;

  const INCOME_PRESETS = ['Salary', 'Business', 'Rental', 'Interest', 'Other income'];

  const EXPENSE_PRESETS = [
    { label: 'Rent', essential: true },
    { label: 'Groceries', essential: true },
    { label: 'Transport', essential: true },
    { label: 'Utilities', essential: true },
    { label: 'School fees', essential: true },
    { label: 'Insurance', essential: true },
    { label: 'Health', essential: true },
    { label: 'Entertainment', essential: false },
    { label: 'Shopping', essential: false },
    { label: 'Other expense', essential: false }
  ];

  const money = (v) => window.FHFormat.money(v);

  function render(container, { onCancel, onNotify }) {
    const saved = window.FHStore.lines();
    let state = {
      income: (saved.income || []).slice(),
      expense: (saved.expense || []).slice()
    };
    let saveTimer = null;

    container.innerHTML = `
      <div class="calc-card">
        <div class="calc-header">
          <div class="calc-title-group">
            <button type="button" id="numBack" class="back-btn" aria-label="Back">${BACK}</button>
            <h2 class="calc-title">Budget</h2>
          </div>
        </div>

        <div id="budgetSummary"></div>

        <details class="acc" open>
          <summary class="acc-head">
            <span class="acc-label"><span class="acc-chevron"></span>Income</span>
            <span class="acc-value" id="incTotal">—</span>
          </summary>
          <div class="acc-body">
            <div id="incList"></div>
            <div class="add-row">
              <select id="incAdd" class="field-select">
                <option value="">+ Add income</option>
                ${INCOME_PRESETS.map((p) => `<option value="${p}">${p}</option>`).join('')}
                <option value="__custom">Custom…</option>
              </select>
            </div>
          </div>
        </details>

        <details class="acc" open>
          <summary class="acc-head">
            <span class="acc-label"><span class="acc-chevron"></span>Expenses</span>
            <span class="acc-value" id="expTotal">—</span>
          </summary>
          <div class="acc-body">
            <div id="expList"></div>
            <div class="add-row">
              <select id="expAdd" class="field-select">
                <option value="">+ Add expense</option>
                ${EXPENSE_PRESETS.map((p) => `<option value="${p.label}">${p.label}</option>`).join('')}
                <option value="__custom">Custom…</option>
              </select>
            </div>
          </div>
        </details>

        <details class="acc" id="intAcc">
          <summary class="acc-head">
            <span class="acc-label"><span class="acc-chevron"></span>Interest from holdings</span>
            <span class="acc-value" id="intTotal">—</span>
          </summary>
          <div class="acc-body">
            <div id="intList"></div>
            <div class="auto-note">Only the part of a holding not linked to any goal. Link it to a goal and it moves out of income.</div>
          </div>
        </details>

        <details class="acc" id="emiAcc">
          <summary class="acc-head">
            <span class="acc-label"><span class="acc-chevron"></span>Loan EMIs</span>
            <span class="acc-value" id="emiTotal">—</span>
          </summary>
          <div class="acc-body">
            <div id="emiList"></div>
            <div class="auto-note">Managed in the Loans box.</div>
          </div>
        </details>

        <details class="acc">
          <summary class="acc-head">
            <span class="acc-label"><span class="acc-chevron"></span>Insights</span>
            <span class="acc-value" id="insightHint">—</span>
          </summary>
          <div class="acc-body">
            <div id="insights"></div>
          </div>
        </details>

        <div class="rate-note">Saved automatically. Interest and EMIs are added to your totals from Holdings and Loans.</div>
      </div>
    `;

    const incList = container.querySelector('#incList');
    const expList = container.querySelector('#expList');
    const intList = container.querySelector('#intList');
    const emiList = container.querySelector('#emiList');
    const insights = container.querySelector('#insights');

    function essentialFor(label) {
      const p = EXPENSE_PRESETS.filter((x) => x.label === label)[0];
      return p ? p.essential : false;
    }

    function paintLines() {
      incList.innerHTML = state.income.length ? state.income.map((l, i) => `
        <div class="line-row">
          <span class="line-label">${l.label}</span>
          <input class="line-input" type="number" inputmode="numeric" data-kind="income" data-idx="${i}" value="${l.amount || ''}" placeholder="0" />
          <button type="button" class="inst-del" data-remove="income" data-idx="${i}" aria-label="Remove">✕</button>
        </div>
      `).join('') : `<div class="rate-note">No income added yet.</div>`;

      expList.innerHTML = state.expense.length ? state.expense.map((l, i) => `
        <div class="line-row">
          <span class="line-label">${l.label}${l.essential ? '<span class="line-tag">essential</span>' : ''}</span>
          <input class="line-input" type="number" inputmode="numeric" data-kind="expense" data-idx="${i}" value="${l.amount || ''}" placeholder="0" />
          <button type="button" class="inst-del" data-remove="expense" data-idx="${i}" aria-label="Remove">✕</button>
        </div>
      `).join('') : `<div class="rate-note">No expenses added yet.</div>`;

      wireLines();
      paintAll();
    }

    function wireLines() {
      container.querySelectorAll('.line-input').forEach((el) => {
        el.addEventListener('input', () => {
          const kind = el.dataset.kind;
          const idx = Number(el.dataset.idx);
          state[kind][idx].amount = Number(el.value) || 0;
          persist();
          paintAll();
        });
      });
      container.querySelectorAll('[data-remove]').forEach((el) => {
        el.addEventListener('click', () => {
          state[el.dataset.remove].splice(Number(el.dataset.idx), 1);
          paintLines();
          saveNow();
        });
      });
    }

    function persist() {
      const clean = {
        income: state.income.filter((l) => l.label).map((l) => ({ label: l.label, amount: Number(l.amount) || 0 })),
        expense: state.expense.filter((l) => l.label).map((l) => ({ label: l.label, amount: Number(l.amount) || 0, essential: !!l.essential }))
      };
      window.FHStore.setLines(clean);
      window.FHBudget.syncProfile();
    }

    function scheduleSave() {
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = setTimeout(() => persist(), 350);
    }

    function saveNow() {
      if (saveTimer) clearTimeout(saveTimer);
      persist();
    }

    function paintAll() {
      const t = window.FHBudget.totals();

      // har accordion ka total uske apne items ka — auto sections alag hain
      container.querySelector('#incTotal').textContent = money(t.manualIncome);
      container.querySelector('#expTotal').textContent = money(t.manualExpense);

      // interest section
      const intAcc = container.querySelector('#intAcc');
      intAcc.style.display = t.interestRows.length ? '' : 'none';
      container.querySelector('#intTotal').textContent = money(t.interestTotal);
      intList.innerHTML = t.interestRows.map((r) => `
        <div class="line-row">
          <span class="line-label">${r.label}${r.freePct !== undefined && r.freePct < 100 ? '<span class="line-tag">' + r.freePct + '% free</span>' : ''}</span>
          <span class="line-value">${money(r.amount)}</span>
          <span></span>
        </div>
      `).join('');

      // emi section
      const emiAcc = container.querySelector('#emiAcc');
      emiAcc.style.display = t.emiRows.length ? '' : 'none';
      container.querySelector('#emiTotal').textContent = money(t.emiTotal);
      emiList.innerHTML = t.emiRows.map((r) => `
        <div class="line-row">
          <span class="line-label">${r.label}</span>
          <span class="line-value">${money(r.amount)}</span>
          <span></span>
        </div>
      `).join('');

      // summary
      container.querySelector('#budgetSummary').innerHTML = `
        <div class="budget-summary">
          <div class="bs-row"><span>Income you entered</span><strong>${money(t.manualIncome)}</strong></div>
          ${t.interestTotal > 0 ? `<div class="bs-row bs-auto"><span>+ Interest from holdings</span><strong>${money(t.interestTotal)}</strong></div>` : ''}
          <div class="bs-row"><span>Expenses you entered</span><strong>${money(t.manualExpense)}</strong></div>
          ${t.emiTotal > 0 ? `<div class="bs-row bs-auto"><span>+ Loan EMIs</span><strong>${money(t.emiTotal)}</strong></div>` : ''}
          <div class="bs-row bs-total"><span>Total income</span><strong>${money(t.income)}</strong></div>
          <div class="bs-row bs-total"><span>Total expense</span><strong>${money(t.expense)}</strong></div>
          <div class="bs-row bs-main"><span>You save</span><strong>${t.rate === null ? '—' : (Math.abs(t.rate) < 1 ? t.rate.toFixed(1) : Math.round(t.rate)) + '% · ' + money(t.savings)}</strong></div>
        </div>
      `;

      if (t.rate === null) { insights.innerHTML = ''; container.querySelector('#insightHint').textContent = '—'; return; }
      container.querySelector('#insightHint').textContent = (Math.abs(t.rate) < 1 ? t.rate.toFixed(1) : Math.round(t.rate)) + '% saved';

      const top = state.expense
        .filter((l) => Number(l.amount) > 0)
        .sort((a, b) => b.amount - a.amount)
        .slice(0, 3);

      insights.innerHTML = `
        ${top.length ? `
          <div class="insight-card">
            <div class="insight-title">Biggest expenses</div>
            ${top.map((l) => `<div class="insight-row"><span>${l.label}</span><strong>${money(l.amount)}</strong></div>`).join('')}
          </div>
        ` : ''}

        <div class="insight-card">
          <div class="insight-title">50 / 30 / 20 check</div>
          <div class="insight-row"><span>Needs (target 50%)</span><strong>${((t.essentials / t.income) * 100).toFixed(0)}%</strong></div>
          <div class="insight-row"><span>Wants (target 30%)</span><strong>${((t.wants / t.income) * 100).toFixed(0)}%</strong></div>
          <div class="insight-row"><span>Savings (target 20%)</span><strong>${(Math.abs(t.rate) < 1 ? t.rate.toFixed(1) : Math.round(t.rate))}%</strong></div>
        </div>

        ${t.essentials > 0 ? `
          <div class="insight-card">
            <div class="insight-title">Emergency fund target</div>
            <div class="insight-row"><span>6 months of essentials</span><strong>${money(t.essentials * 6)}</strong></div>
          </div>
        ` : ''}
      `;
    }

    function addLine(kind, label) {
      if (kind === 'income') state.income.push({ label, amount: 0 });
      else state.expense.push({ label, amount: 0, essential: essentialFor(label) });
      paintLines();
      saveNow();
    }

    container.querySelector('#incAdd').addEventListener('change', async (e) => {
      const v = e.target.value;
      e.target.value = '';
      if (!v) return;
      if (v === '__custom') {
        const name = ((window.FHDialog ? await window.FHDialog.prompt('Income category name') : window.prompt('Income category name')) || '').trim();
        if (name) addLine('income', name);
      } else addLine('income', v);
    });

    container.querySelector('#expAdd').addEventListener('change', async (e) => {
      const v = e.target.value;
      e.target.value = '';
      if (!v) return;
      if (v === '__custom') {
        const name = ((window.FHDialog ? await window.FHDialog.prompt('Expense category name') : window.prompt('Expense category name')) || '').trim();
        if (name) addLine('expense', name);
      } else addLine('expense', v);
    });

    container.querySelector('#numBack').addEventListener('click', () => {
      saveNow();
      if (onNotify) onNotify('Budget saved');
      onCancel();
    });

    paintLines();
  }

  return { render };
})();
