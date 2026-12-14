/* js/storage.js — ek jagah sab local data */
window.FHStore = (() => {
  const KEYS = {
    fav: 'hisu_favourites_v1',
    recent: 'hisu_recents_v1',
    theme: 'hisu_theme_v1',
    plans: 'hisu_plans_v1',
    profile: 'hisu_profile_v1',
    instruments: 'hisu_instruments_v1',
    reading: 'hisu_reading_v1',
    bills: 'hisu_bills_v1',
    read: 'hisu_read_v1',
    quiz: 'hisu_quiz_v1',
    billLog: 'hisu_bill_log_v1',
    goals: 'hisu_goals_v1',
    liabilities: 'hisu_liabilities_v1',
    lines: 'hisu_money_lines_v1',
    onboarded: 'hisu_onboarded_v1',
    hideMoney: 'hisu_hide_money_v1',
    coach: 'hisu_coach_dismissed_v1'
  };

  function read(key, fallback) {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
    catch (e) { return fallback; }
  }
  function write(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); return true; }
    catch (e) { return false; }
  }

  function favourites() { const v = read(KEYS.fav, []); return Array.isArray(v) ? v : []; }
  function isFavourite(id) { return favourites().indexOf(id) !== -1; }
  function toggleFavourite(id) {
    const list = favourites();
    const i = list.indexOf(id);
    if (i >= 0) list.splice(i, 1); else list.push(id);
    write(KEYS.fav, list);
    return i < 0;
  }

  function recents() { const v = read(KEYS.recent, []); return Array.isArray(v) ? v : []; }
  function pushRecent(id) {
    let list = recents().filter((x) => x !== id);
    list.unshift(id);
    list = list.slice(0, 8);
    write(KEYS.recent, list);
    return list;
  }

  function theme() {
    const t = read(KEYS.theme, null);
    if (t === 'dark' || t === 'light') return t;
    try {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch (e) { return 'light'; }
  }
  function setTheme(t) { write(KEYS.theme, t); return t; }
  function applyTheme(t) { document.documentElement.setAttribute('data-theme', t); }

  function plans() { const v = read(KEYS.plans, []); return Array.isArray(v) ? v : []; }
  function savePlan(plan) {
    const list = plans();
    const i = list.findIndex((p) => p.id === plan.id);
    if (i >= 0) list[i] = plan; else list.unshift(plan);
    write(KEYS.plans, list);
    return list;
  }
  function deletePlan(id) { const list = plans().filter((p) => p.id !== id); write(KEYS.plans, list); return list; }

  function profile() {
    const v = read(KEYS.profile, {});
    return (v && typeof v === 'object') ? v : {};
  }
  function setProfile(patch) {
    const next = Object.assign({}, profile(), patch || {});
    write(KEYS.profile, next);
    return next;
  }

  function exportPlans() {
    return JSON.stringify({ plans: plans(), profile: profile() }, null, 2);
  }

  function exportAll() {
    return JSON.stringify({
      app: 'HISU',
      version: 1,
      exportedOn: new Date().toISOString().slice(0, 10),
      profile: profile(),
      instruments: instruments(),
      liabilities: liabilities(),
      goals: goals(),
      moneyLines: lines(),
      bills: bills(),
      billLog: billLog(),
      read: readState(),
      quiz: quizScores(),
      plans: plans(),
      favourites: favourites()
    }, null, 2);
  }

  function importAll(raw) {
    let data = null;
    try { data = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { return { ok: false, error: 'Invalid file' }; }
    if (!data || typeof data !== 'object') return { ok: false, error: 'Invalid file' };

    const arr = (v) => (Array.isArray(v) ? v : []);
    if (data.instruments) write(KEYS.instruments, arr(data.instruments));
    if (data.plans) write(KEYS.plans, arr(data.plans));
    if (data.goals) write(KEYS.goals, arr(data.goals));
    if (data.liabilities) write(KEYS.liabilities, arr(data.liabilities));
    if (data.moneyLines) write(KEYS.lines, data.moneyLines);
    if (data.profile) write(KEYS.profile, data.profile);
    if (data.favourites) write(KEYS.fav, arr(data.favourites));
    if (data.reading) write(KEYS.reading, arr(data.reading));
    if (data.bills) write(KEYS.bills, arr(data.bills));
    if (data.quiz) write(KEYS.quiz, data.quiz);
    if (data.billLog) write(KEYS.billLog, data.billLog);
    return { ok: true };
  }

  function clearAll() {
    [KEYS.fav, KEYS.recent, KEYS.plans, KEYS.profile, KEYS.instruments, KEYS.reading, KEYS.goals, KEYS.liabilities, KEYS.lines, KEYS.bills, KEYS.billLog, KEYS.read, KEYS.quiz].forEach((k) => {
      try { localStorage.removeItem(k); } catch (e) {}
    });
  }

  // ---- instruments (FD, RD, PPF ...) ----
  const INSTRUMENT_LIMIT = Infinity;   // koi cap nahi

  function instruments() { const v = read(KEYS.instruments, []); return Array.isArray(v) ? v : []; }
  function instrumentCount() { return instruments().length; }
  function canAddInstrument() { return true; }
  function saveInstrument(inst) {
    const list = instruments();
    const i = list.findIndex((x) => x.id === inst.id);
    if (i >= 0) list[i] = inst;
    else list.push(inst);
    write(KEYS.instruments, list);
    return { ok: true, list };
  }
  function deleteInstrument(id) {
    const list = instruments().filter((x) => x.id !== id);
    write(KEYS.instruments, list);
    return list;
  }
  function getInstrument(id) { return instruments().find((x) => x.id === id) || null; }

  // ---- income / expense lines ----
  function lines() {
    const v = read(KEYS.lines, null);
    if (v && typeof v === 'object' && Array.isArray(v.income) && Array.isArray(v.expense)) return v;
    return { income: [], expense: [] };
  }
  function setLines(next) {
    const safe = {
      income: (next && next.income) || [],
      expense: (next && next.expense) || []
    };
    write(KEYS.lines, safe);
    const incomeTotal = safe.income.reduce((s, l) => s + (Number(l.amount) || 0), 0);
    const expenseTotal = safe.expense.reduce((s, l) => s + (Number(l.amount) || 0), 0);
    setProfile({ income: incomeTotal, expense: expenseTotal });
    return safe;
  }

  // ---- privacy: hero numbers hide ----
  function moneyHidden() { return read(KEYS.hideMoney, false) === true; }
  function setMoneyHidden(v) { write(KEYS.hideMoney, !!v); }

  // ---- onboarding + coach ----
  function onboarded() { return read(KEYS.onboarded, false) === true; }
  function setOnboarded(v) { write(KEYS.onboarded, !!v); }
  function coachDismissed() {
    const v = read(KEYS.coach, {});
    return v && typeof v === 'object' ? v : {};
  }
  function dismissCoach(id) {
    const map = coachDismissed();
    map[id] = Date.now();
    write(KEYS.coach, map);
  }

  // ---- goals ----
  function goals() { const v = read(KEYS.goals, []); return Array.isArray(v) ? v : []; }
  function getGoal(id) { return goals().filter((g) => g.id === id)[0] || null; }
  function saveGoal(goal) {
    const list = goals();
    const i = list.findIndex((g) => g.id === goal.id);
    if (i >= 0) list[i] = goal; else list.unshift(goal);
    write(KEYS.goals, list);
    return list;
  }
  function deleteGoal(id) {
    const list = goals().filter((g) => g.id !== id);
    write(KEYS.goals, list);
    return list;
  }

  // ---- liabilities (loans, credit cards) ----
  function liabilities() { const v = read(KEYS.liabilities, []); return Array.isArray(v) ? v : []; }
  function getLiability(id) { return liabilities().filter((l) => l.id === id)[0] || null; }
  function saveLiability(item) {
    const list = liabilities();
    const i = list.findIndex((l) => l.id === item.id);
    if (i >= 0) list[i] = item; else list.unshift(item);
    write(KEYS.liabilities, list);
    return list;
  }
  function deleteLiability(id) {
    const list = liabilities().filter((l) => l.id !== id);
    write(KEYS.liabilities, list);
    return list;
  }

  // ---- saved reading (articles) ----
  // ---- Learn progress ----
  function readState() {
    const v = read(KEYS.read, {});
    return v && typeof v === 'object' ? v : {};
  }

  function readMap() {
    const s = readState();
    return s.read && typeof s.read === 'object' ? s.read : {};
  }

  function isRead(id) { return !!readMap()[id]; }

  function markRead(id) {
    const s = readState();
    s.read = s.read || {};
    if (!s.read[id]) {
      s.read[id] = Date.now();
      const today = new Date().toISOString().slice(0, 10);
      const yest = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      s.streak = s.streak || { last: null, count: 0 };
      if (s.streak.last === today) { /* same day */ }
      else if (s.streak.last === yest) s.streak.count = (s.streak.count || 0) + 1;
      else s.streak.count = 1;
      s.streak.last = today;
      write(KEYS.read, s);
      return true;
    }
    return false;
  }

  function streak() {
    const s = readState();
    const st = s.streak || { last: null, count: 0 };
    const today = new Date().toISOString().slice(0, 10);
    const yest = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    if (st.last !== today && st.last !== yest) return { count: 0, last: st.last };
    return st;
  }

  function quizScores() {
    const v = read(KEYS.quiz, {});
    return v && typeof v === 'object' ? v : {};
  }

  function saveQuiz(articleId, score, total) {
    const s = quizScores();
    const prev = s[articleId];
    if (!prev || score >= prev.score) s[articleId] = { score, total, at: Date.now() };
    write(KEYS.quiz, s);
    return s[articleId];
  }

  function bills() { const v = read(KEYS.bills, []); return Array.isArray(v) ? v : []; }
  function saveBills(list) { write(KEYS.bills, Array.isArray(list) ? list : []); return bills(); }
  function billLog() { const v = read(KEYS.billLog, {}); return v && typeof v === 'object' ? v : {}; }
  function saveBillLog(map) { write(KEYS.billLog, map && typeof map === 'object' ? map : {}); return billLog(); }

  function reading() { const v = read(KEYS.reading, []); return Array.isArray(v) ? v : []; }
  function isSaved(id) { return reading().indexOf(id) >= 0; }
  function toggleSaved(id) {
    const list = reading();
    const i = list.indexOf(id);
    if (i >= 0) list.splice(i, 1); else list.unshift(id);
    write(KEYS.reading, list);
    return i < 0;
  }

  return {
    favourites, isFavourite, toggleFavourite,
    instruments, instrumentCount, canAddInstrument, saveInstrument, deleteInstrument, getInstrument,
    reading, isSaved, toggleSaved,
    lines, setLines,
    moneyHidden, setMoneyHidden,
    onboarded, setOnboarded, coachDismissed, dismissCoach,
    goals, getGoal, saveGoal, deleteGoal,
    liabilities, getLiability, saveLiability, deleteLiability,
    INSTRUMENT_LIMIT,
    recents, pushRecent,
    theme, setTheme, applyTheme,
    plans, savePlan, deletePlan, exportPlans, exportAll, importAll, clearAll,
    bills, saveBills, billLog, saveBillLog,
    readMap, isRead, markRead, streak, quizScores, saveQuiz,
    profile, setProfile
  };
})();
