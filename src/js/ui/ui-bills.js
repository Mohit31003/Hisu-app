/* js/ui/ui-bills.js — Bills tab: this month, waiting amount, due, paid */
window.FHUIBills = (() => {
  const BACK = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`;
  const money = (v) => window.FHFormat.money(v);

  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  function fmtDate(d) {
    try { return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }); }
    catch (e) { return String(d); }
  }

  let monthOffset = 0;   // 0 = is mahina, -1 = pichhla

  function refDate() {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth() + monthOffset, 1);
  }

  function render(container, opts) {
    const { onAdd, onEdit, onNotify, onBack } = opts;
    const ref = refDate();
    const sum = window.FHBills.summary(ref);
    const isCurrent = monthOffset === 0;

    const waiting = sum.rows.filter((r) => r.status === 'waiting');
    const due = sum.rows.filter((r) => r.status === 'unpaid').sort((a, b) => a.dueDate - b.dueDate);
    const paid = sum.rows.filter((r) => r.status === 'paid');

    container.innerHTML = `
      <div class="page-head" style="padding-bottom:6px;">
        ${typeof onBack === 'function' ? `<button type="button" id="billsBack" class="back-btn" aria-label="Back" style="margin-bottom:6px;"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg></button>` : ''}
      </div>
      <div class="page-head">
        <h1 class="page-title">Bills</h1>
        <p class="page-sub">Tracked separately from your budget</p>
      </div>

      <div class="bill-month">
        <button type="button" class="month-btn" id="mPrev" aria-label="Previous month">‹</button>
        <span class="month-label">${MONTHS[ref.getMonth()]} ${ref.getFullYear()}</span>
        <button type="button" class="month-btn" id="mNext" aria-label="Next month" ${isCurrent ? 'disabled' : ''}>›</button>
      </div>

      ${sum.rows.length ? `
        <div class="bill-summary">
          <div class="bill-sum-row"><span>Total this month</span><strong>${money(sum.total)}</strong></div>
          <div class="bill-sum-row"><span>Paid</span><strong>${money(sum.paidTotal)} · ${sum.paidCount}</strong></div>
          <div class="bill-sum-row"><span>Still to pay</span><strong>${money(sum.dueTotal)} · ${sum.dueCount}</strong></div>
          ${sum.waitingCount ? `<div class="bill-sum-row warn"><span>Waiting for amount</span><strong>${sum.waitingCount}</strong></div>` : ''}
        </div>
      ` : ''}

      <button type="button" id="billAdd" class="secondary-btn full-width" style="margin-bottom:12px;">Add a bill</button>

      ${sum.rows.length ? `
        ${waiting.length ? `
          <div class="bill-group">
            <div class="bill-group-head warn">Waiting for amount</div>
            ${waiting.map((c) => `
              <div class="bill-card">
                <div class="bill-card-top">
                  <span class="bill-name">${c.bill.name}</span>
                  <span class="bill-due">due ${fmtDate(c.dueDate)}</span>
                </div>
                <div class="bill-card-sub">${c.lastAmount ? 'Last month ' + money(c.lastAmount) : 'Enter this month\u2019s amount'}</div>
                <div class="bill-amt-row">
                  <input class="bill-amt-input" type="number" inputmode="numeric" placeholder="Amount ₹" data-amt-for="${c.bill.id}" data-key="${c.key}" />
                  <button type="button" class="bill-save-btn" data-save-amt="${c.bill.id}" data-key="${c.key}">Save</button>
                </div>
              </div>
            `).join('')}
          </div>
        ` : ''}

        ${due.length ? `
          <div class="bill-group">
            <div class="bill-group-head">Due</div>
            ${due.map((c) => `
              <div class="bill-card">
                <div class="bill-card-top">
                  <span class="bill-name">${c.bill.name}</span>
                  <span class="bill-due ${c.daysLeft <= 3 ? 'soon' : ''}">${c.daysLeft === 0 ? 'due today' : (c.daysLeft > 0 ? 'due ' + fmtDate(c.dueDate) + ' · ' + c.daysLeft + 'd' : 'overdue ' + Math.abs(c.daysLeft) + 'd')}</span>
                </div>
                <div class="bill-card-value">${money(c.amount)}</div>
                <div class="bill-actions">
                  ${c.bill.upiId && c.amount > 0 ? `<button type="button" class="bill-pay-btn" data-pay="${c.bill.id}" data-key="${c.key}" data-amt="${c.amount}">Pay now</button>` : ''}
                  <button type="button" class="bill-mark-btn" data-paid="${c.bill.id}" data-key="${c.key}" data-amt="${c.amount}">Mark paid</button>
                  <button type="button" class="bill-edit-btn" data-edit="${c.bill.id}">Edit</button>
                </div>
              </div>
            `).join('')}
          </div>
        ` : ''}

        ${paid.length ? `
          <div class="bill-group">
            <div class="bill-group-head ok">Paid</div>
            ${paid.map((c) => `
              <div class="bill-card paid">
                <div class="bill-card-top">
                  <span class="bill-name">${c.bill.name}</span>
                  <span class="bill-due">${c.paidOn ? 'paid ' + c.paidOn : 'paid'}</span>
                </div>
                <div class="bill-card-value">${money(c.amount)}</div>
                <div class="bill-actions">
                  <button type="button" class="bill-edit-btn" data-unpaid="${c.bill.id}" data-key="${c.key}" data-amt="${c.amount}">Mark unpaid</button>
                </div>
              </div>
            `).join('')}
          </div>
        ` : ''}
      ` : `
        <div class="calc-card">
          <div class="empty-state">
            <div class="empty-title">No bills yet</div>
            <div class="empty-text">Add rent, electricity, school fees — the app will remind you before each due date.</div>
          </div>
        </div>
      `}
    `;

    // month nav
    const billsBackBtn = container.querySelector('#billsBack');
    if (billsBackBtn && typeof onBack === 'function') billsBackBtn.addEventListener('click', onBack);

    container.querySelector('#mPrev').addEventListener('click', () => { monthOffset -= 1; render(container, opts); });
    const next = container.querySelector('#mNext');
    if (next) next.addEventListener('click', () => { if (monthOffset < 0) { monthOffset += 1; render(container, opts); } });

    const add = container.querySelector('#billAdd');
    if (add) add.addEventListener('click', onAdd);

    // amount save
    container.querySelectorAll('[data-save-amt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const input = container.querySelector('[data-amt-for="' + btn.dataset.saveAmt + '"]');
        const val = Number(input && input.value);
        if (!(val > 0)) { if (onNotify) onNotify('Enter the amount first'); return; }
        window.FHBills.setAmount(btn.dataset.saveAmt, btn.dataset.key, val);
        if (onNotify) onNotify('Amount saved');
        render(container, opts);
      });
    });

    // mark paid / unpaid
    container.querySelectorAll('[data-paid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.FHBills.setPaid(btn.dataset.paid, btn.dataset.key, true, Number(btn.dataset.amt));
        if (onNotify) onNotify('Marked as paid');
        render(container, opts);
      });
    });

    container.querySelectorAll('[data-unpaid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.FHBills.setPaid(btn.dataset.unpaid, btn.dataset.key, false, Number(btn.dataset.amt));
        render(container, opts);
      });
    });

    // pay now (UPI)
    container.querySelectorAll('[data-pay]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const bill = window.FHBills.list().filter((b) => b.id === btn.dataset.pay)[0];
        if (!bill) return;
        const link = window.FHBills.upiLink(bill, Number(btn.dataset.amt));
        if (!link) { if (onNotify) onNotify('Add a UPI ID to this bill first'); return; }
        window.location.href = link;
        setTimeout(() => {
          const paid = window.confirm('Did the payment go through?\n\nTap OK to mark it paid, Cancel to keep it unpaid.');
          if (paid) {
            window.FHBills.setPaid(btn.dataset.pay, btn.dataset.key, true, Number(btn.dataset.amt));
            render(container, opts);
          }
        }, 1200);
      });
    });

    container.querySelectorAll('[data-edit]').forEach((el) => {
      el.addEventListener('click', () => onEdit(el.dataset.edit));
    });
  }

  /* ---------------- add / edit form ---------------- */
  function form(container, opts) {
    const { id, onSave, onCancel, onNotify } = opts;
    const existing = id ? window.FHBills.list().filter((b) => b.id === id)[0] : null;
    const v = (k, f) => (existing && existing[k] !== undefined && existing[k] !== null ? existing[k] : f);
    const today = new Date().toISOString().slice(0, 10);

    container.innerHTML = `
      <div class="calc-card">
        <div class="calc-header">
          <div class="calc-title-group">
            <button type="button" id="bfBack" class="back-btn" aria-label="Back">${BACK}</button>
            <h2 class="calc-title">${existing ? 'Edit bill' : 'Add a bill'}</h2>
          </div>
        </div>

        <div class="form-grid">
          <label class="form-field">
            <span>Bill name</span>
            <input id="bfName" type="text" value="${v('name', '')}" placeholder="e.g. BESCOM electricity" />
          </label>

          <label class="form-field">
            <span>Type</span>
            <select id="bfType">
              ${window.FHBills.TYPES.map((t) => `<option value="${t}" ${v('type', 'Electricity') === t ? 'selected' : ''}>${t}</option>`).join('')}
            </select>
          </label>

          <label class="form-field">
            <span>Amount type</span>
            <select id="bfAmountType">
              <option value="fixed" ${v('amountType', 'fixed') === 'fixed' ? 'selected' : ''}>Fixed — same every month</option>
              <option value="variable" ${v('amountType', 'fixed') === 'variable' ? 'selected' : ''}>Variable — changes monthly</option>
            </select>
          </label>

          <label class="form-field" id="bfAmountWrap">
            <span>Amount (₹)</span>
            <input id="bfAmount" type="number" inputmode="numeric" value="${v('amount', '')}" placeholder="e.g. 4500" />
          </label>

          <label class="form-field" id="bfArriveWrap" style="display:none;">
            <span>Bill usually arrives on (day)</span>
            <input id="bfArrive" type="number" min="1" max="28" inputmode="numeric" value="${v('arriveDay', 1)}" />
          </label>

          <label class="form-field">
            <span>Due day (1-28)</span>
            <input id="bfDue" type="number" min="1" max="28" inputmode="numeric" value="${v('dueDay', 10)}" />
          </label>

          <label class="form-field">
            <span>Repeat</span>
            <select id="bfRepeat">
              ${window.FHBills.REPEATS.map((r) => `<option value="${r.id}" ${v('repeat', 'monthly') === r.id ? 'selected' : ''}>${r.label}</option>`).join('')}
            </select>
          </label>

          <label class="form-field" id="bfOnceWrap" style="display:none;">
            <span>One-time due date</span>
            <input id="bfOnceDate" type="date" value="${v('dueDate', today)}" />
          </label>

          <label class="form-field">
            <span>UPI ID for Pay now (optional)</span>
            <input id="bfUpi" type="text" value="${v('upiId', '')}" placeholder="e.g. bescom@upi" />
          </label>
        </div>

        <button type="button" id="bfSave" class="secondary-btn full-width" style="margin-top:14px;">${existing ? 'Save changes' : 'Add bill'}</button>
        ${existing ? `<button type="button" id="bfDelete" class="ob-skip" style="color:#dc2626;">Delete this bill</button>` : ''}
        <div class="rate-note">Bills stay separate from your budget. Reminders go out automatically 3 days before the due date, at 9:00 AM. UPI ID is only used to open your UPI app for "Pay now" — the app never processes payments.</div>
      </div>
    `;

    const amountType = container.querySelector('#bfAmountType');
    const amountWrap = container.querySelector('#bfAmountWrap');
    const arriveWrap = container.querySelector('#bfArriveWrap');
    const repeatSel = container.querySelector('#bfRepeat');
    const onceWrap = container.querySelector('#bfOnceWrap');

    function apply() {
      const variable = amountType.value === 'variable';
      amountWrap.style.display = variable ? 'none' : '';
      arriveWrap.style.display = variable ? '' : 'none';
      onceWrap.style.display = repeatSel.value === 'once' ? '' : 'none';
    }
    amountType.addEventListener('change', apply);
    repeatSel.addEventListener('change', apply);
    apply();

    container.querySelector('#bfBack').addEventListener('click', onCancel);

    container.querySelector('#bfSave').addEventListener('click', () => {
      const name = (container.querySelector('#bfName').value || '').trim();
      if (!name) { if (onNotify) onNotify('Give the bill a name'); return; }

      const type = container.querySelector('#bfType').value;
      const aType = amountType.value;
      const amount = Number(container.querySelector('#bfAmount').value) || 0;
      if (aType === 'fixed' && !(amount > 0)) { if (onNotify) onNotify('Enter the amount'); return; }

      const bill = {
        id: existing ? existing.id : 'bill-' + Date.now(),
        name,
        type,
        amountType: aType,
        amount: aType === 'fixed' ? amount : 0,
        arriveDay: Math.min(28, Math.max(1, Number(container.querySelector('#bfArrive').value) || 1)),
        dueDay: Math.min(28, Math.max(1, Number(container.querySelector('#bfDue').value) || 10)),
        repeat: repeatSel.value,
        dueDate: repeatSel.value === 'once' ? container.querySelector('#bfOnceDate').value : null,
        remindBefore: 3,
        upiId: (container.querySelector('#bfUpi').value || '').trim(),
        createdAt: existing ? existing.createdAt : new Date().toISOString().slice(0, 10)
      };

      window.FHBills.save(bill);
      onSave(bill);
    });

    const del = container.querySelector('#bfDelete');
    if (del) del.addEventListener('click', () => {
      const ok = window.confirm('Delete this bill? Its history will also be removed.');
      if (!ok) return;
      window.FHBills.remove(existing.id);
      onCancel();
    });
  }

  return { render, form };
})();
