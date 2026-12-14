/* js/goals.js — goals engine: progress + monthly needed */
window.FHGoals = (() => {
  const TYPES = [
    { id: 'emergency',  label: 'Emergency fund', inflation: 6,  ret: 6 },
    { id: 'education',  label: 'Education',      inflation: 8,  ret: 10 },
    { id: 'marriage',   label: 'Marriage',       inflation: 6,  ret: 10 },
    { id: 'retirement', label: 'Retirement',     inflation: 6,  ret: 10 },
    { id: 'home',       label: 'Home',           inflation: 7,  ret: 10 },
    { id: 'custom',     label: 'Custom',         inflation: 6,  ret: 10 }
  ];

  function typeOf(id) { return TYPES.filter((t) => t.id === id)[0] || TYPES[5]; }

  function monthsBetween(from, to) {
    const y = to.getFullYear() - from.getFullYear();
    const m = to.getMonth() - from.getMonth();
    let total = y * 12 + m;
    if (to.getDate() < from.getDate()) total -= 1;
    return Math.max(0, total);
  }

  // goal ka return linked holdings se aata hai (weighted by value); manual assets 8% maan lete hain
  function effectiveReturn(goal, holdings) {
    const list = holdings || [];
    const byId = {};
    list.forEach((h) => { byId[h.id] = h; });

    let weight = 0;
    let acc = 0;
    (goal.links || []).forEach((l) => {
      const h = byId[l.holdingId];
      if (!h) return;
      const r = window.FHInstruments.compute(h);
      const pct = Math.max(0, Math.min(100, Number(l.pct) || 0));
      const val = (r.currentValue * pct) / 100;
      if (val <= 0) return;
      const rate = r.manual ? 8 : (Number(r.rate) || 8);
      weight += val;
      acc += val * rate;
    });

    if (weight <= 0) return 8;                 // kuch linked nahi
    return acc / weight;
  }

  // holding value x allocation% for every goal
  function savedFor(goal, holdings, valuesById) {
    const manual = Math.max(0, Number(goal.manualSaved) || 0);
    const linked = (goal.links || []).reduce((sum, l) => {
      const v = valuesById[l.holdingId];
      if (!v) return sum;
      const pct = Math.max(0, Math.min(100, Number(l.pct) || 0));
      return sum + (v * pct) / 100;
    }, 0);
    return manual + linked;
  }

  function compute(goal, holdings, now) {
    const today = now || new Date();
    const target = Math.max(0, Number(goal.targetAmount) || 0);
    const list = holdings || [];

    const valuesById = {};
    list.forEach((h) => {
      const r = window.FHInstruments.compute(h, today);
      valuesById[h.id] = r.currentValue;
    });

    const saved = savedFor(goal, list, valuesById);
    const remaining = Math.max(0, target - saved);
    const targetDate = goal.targetDate ? new Date(goal.targetDate + 'T00:00:00') : null;
    const monthsLeft = targetDate ? monthsBetween(today, targetDate) : 0;
    const ret = Math.max(0, effectiveReturn(goal, list));
    const i = ret / 1200;

    let monthly = 0;
    if (remaining > 0 && monthsLeft > 0) {
      monthly = i === 0 ? remaining / monthsLeft : (remaining * i) / (Math.pow(1 + i, monthsLeft) - 1);
    } else if (remaining > 0 && monthsLeft === 0) {
      monthly = remaining; // date aa gayi, poora abhi chahiye
    }

    const progress = target > 0 ? Math.min(100, (saved / target) * 100) : 0;

    return {
      goal,
      type: typeOf(goal.type),
      target,
      saved,
      remaining,
      progress,
      monthsLeft,
      monthly,
      ret,
      done: remaining <= 0,
      targetDate
    };
  }

  // ek holding par saare goals ka allocation% — 100 se zyada nahi hona chahiye
  function allocationUsage(goals, excludeGoalId) {
    const used = {};
    (goals || []).forEach((g) => {
      if (excludeGoalId && g.id === excludeGoalId) return;
      (g.links || []).forEach((l) => {
        used[l.holdingId] = (used[l.holdingId] || 0) + (Number(l.pct) || 0);
      });
    });
    return used;
  }

  function availableFor(goals, holdingId, goalId) {
    const used = allocationUsage(goals, goalId);
    return Math.max(0, 100 - (used[holdingId] || 0));
  }

  return { TYPES, typeOf, compute, savedFor, allocationUsage, availableFor, effectiveReturn };
})();
