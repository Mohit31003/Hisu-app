/* js/engine/bills.js — monthly bills: fixed + variable, cycles, reminders */
window.FHBills = (() => {
  const DAY = 86400000;

  const TYPES = [
    'Electricity', 'Water', 'Gas', 'Broadband', 'Mobile', 'DTH / Cable',
    'Rent', 'School / College fees', 'Insurance', 'Credit card',
    'Society maintenance', 'Subscription', 'Other'
  ];

  const REPEATS = [
    { id: 'monthly', label: 'Every month' },
    { id: 'quarterly', label: 'Every 3 months' },
    { id: 'yearly', label: 'Every year' },
    { id: 'once', label: 'One time' }
  ];

  function money(v) { return window.FHFormat.money(v); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function monthKey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1); }
  function daysInMonth(y, m) { return new Date(y, m + 1, 0).getDate(); }
  function clampDay(day, y, m) { return Math.min(Math.max(1, Number(day) || 1), daysInMonth(y, m)); }

  function list() { return window.FHStore.bills(); }
  function log() { return window.FHStore.billLog(); }

  function save(bill) {
    const all = list().slice();
    const i = all.findIndex((b) => b.id === bill.id);
    if (i >= 0) all[i] = bill; else all.unshift(bill);
    window.FHStore.saveBills(all);
    return bill;
  }

  function remove(id) {
    window.FHStore.saveBills(list().filter((b) => b.id !== id));
    const lg = log();
    Object.keys(lg).forEach((k) => { if (k.indexOf(id + '|') === 0) delete lg[k]; });
    window.FHStore.saveBillLog(lg);
  }

  function activeInMonth(bill, ref) {
    const created = bill.createdAt ? new Date(bill.createdAt + 'T00:00:00') : ref;
    const diff = (ref.getFullYear() - created.getFullYear()) * 12 + (ref.getMonth() - created.getMonth());
    if (diff < 0) return false;
    if (bill.repeat === 'once') {
      if (!bill.dueDate) return false;
      const d = new Date(bill.dueDate + 'T00:00:00');
      return d.getFullYear() === ref.getFullYear() && d.getMonth() === ref.getMonth();
    }
    if (bill.repeat === 'quarterly') return diff % 3 === 0;
    if (bill.repeat === 'yearly') return diff % 12 === 0;
    return true;
  }

  function cycleFor(bill, ref) {
    if (!activeInMonth(bill, ref)) return null;

    const y = ref.getFullYear();
    const m = ref.getMonth();
    const key = bill.id + '|' + monthKey(ref);
    const entry = log()[key] || {};

    let due;
    if (bill.repeat === 'once' && bill.dueDate) {
      due = new Date(bill.dueDate + 'T00:00:00');
    } else {
      due = new Date(y, m, clampDay(bill.dueDay, y, m));
    }

    const arrive = bill.amountType === 'variable'
      ? new Date(y, m, clampDay(bill.arriveDay || 1, y, m))
      : null;

    const today = new Date();
    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const daysLeft = Math.round((new Date(due.getFullYear(), due.getMonth(), due.getDate()) - startOfToday) / DAY);

    const amount = Number(entry.amount) > 0
      ? Number(entry.amount)
      : (bill.amountType === 'fixed' ? Number(bill.amount) || 0 : 0);

    let status = entry.status === 'paid' ? 'paid' : 'unpaid';
    if (status !== 'paid' && bill.amountType === 'variable' && !(Number(entry.amount) > 0)) {
      status = 'waiting';
    }

    return {
      bill,
      key,
      amount,
      status,
      dueDate: due,
      arriveDate: arrive,
      daysLeft,
      paidOn: entry.paidOn || null,
      lastAmount: lastAmountFor(bill.id, ref)
    };
  }

  function lastAmountFor(billId, ref) {
    const lg = log();
    for (let i = 1; i <= 6; i += 1) {
      const d = new Date(ref.getFullYear(), ref.getMonth() - i, 1);
      const hit = lg[billId + '|' + monthKey(d)];
      if (hit && Number(hit.amount) > 0) return Number(hit.amount);
    }
    return null;
  }

  function items(ref) {
    const r = ref || new Date();
    return list().map((b) => cycleFor(b, r)).filter(Boolean);
  }

  function summary(ref) {
    const rows = items(ref);
    const total = rows.reduce((s, r) => s + (r.amount || 0), 0);
    const paid = rows.filter((r) => r.status === 'paid');
    const due = rows.filter((r) => r.status === 'unpaid');
    const waiting = rows.filter((r) => r.status === 'waiting');
    return {
      rows,
      total,
      paidTotal: paid.reduce((s, r) => s + r.amount, 0),
      dueTotal: due.reduce((s, r) => s + r.amount, 0),
      paidCount: paid.length,
      dueCount: due.length,
      waitingCount: waiting.length
    };
  }

  function setAmount(billId, key, amount) {
    const lg = log();
    const prev = lg[key] || {};
    lg[key] = Object.assign({}, prev, { amount: Math.max(0, Number(amount) || 0) });
    window.FHStore.saveBillLog(lg);
  }

  function setPaid(billId, key, paid, amount) {
    const lg = log();
    const prev = lg[key] || {};
    lg[key] = Object.assign({}, prev, {
      amount: Number(amount) > 0 ? Number(amount) : (Number(prev.amount) || 0),
      status: paid ? 'paid' : 'unpaid',
      paidOn: paid ? new Date().toISOString().slice(0, 10) : null
    });
    window.FHStore.saveBillLog(lg);
  }

  function upiLink(bill, amount) {
    if (!bill.upiId) return null;
    const params = [
      'pa=' + encodeURIComponent(bill.upiId),
      'pn=' + encodeURIComponent(bill.name),
      'am=' + (Number(amount) || 0).toFixed(2),
      'cu=INR',
      'tn=' + encodeURIComponent(bill.name + ' bill')
    ];
    return 'upi://pay?' + params.join('&');
  }

  // reminders ke liye: waiting bills + due within remindBefore
  function upcoming(ref, days) {
    const r = ref || new Date();
    const out = [];
    items(r).forEach((c) => {
      if (c.status === 'waiting') {
        const arrive = c.arriveDate || c.dueDate;
        const d = Math.round((new Date(arrive.getFullYear(), arrive.getMonth(), arrive.getDate()) - new Date(r.getFullYear(), r.getMonth(), r.getDate())) / DAY);
        if (d <= (days || 5)) {
          out.push({
            kind: 'bill-amount',
            title: c.bill.name + ' bill — enter the amount',
            sub: c.lastAmount ? 'last month ' + money(c.lastAmount) : 'amount pending',
            date: arrive,
            days: Math.max(0, d)
          });
        }
      } else if (c.status === 'unpaid') {
        const before = 3;   // fixed: due se 3 din pehle
        if (c.daysLeft <= before && c.daysLeft >= -7) {
          out.push({
            kind: 'bill-due',
            title: c.bill.name + ' due',
            sub: money(c.amount),
            date: c.dueDate,
            days: Math.max(0, c.daysLeft)
          });
        }
      }
    });
    return out;
  }

  return { TYPES, REPEATS, list, save, remove, items, summary, cycleFor, setAmount, setPaid, upiLink, upcoming, monthKey };
})();
