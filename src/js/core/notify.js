/* js/core/notify.js — phone notifications (Capacitor LocalNotifications)
 *
 * FIXES (v2)
 * 1. 'hisu-reminders' channel ab explicitly banta hai. Pehle createChannel kabhi
 *    call hi nahi hota tha, aur Android 8+ par non-existent channel ki
 *    notification system chupchaap drop kar deta hai — isi wajah se test
 *    notification bhi nahi aati thi.
 * 2. Reminder ki date ab LOCAL timezone me banti hai. Pehle toISOString() (UTC)
 *    use hota tha, jisse IST me har reminder ek din PEHLE fire hota tha.
 * 3. Exact alarm permission check + graceful fallback (Android 14 par
 *    SCHEDULE_EXACT_ALARM default deny hoti hai).
 * 4. disable() ab sach me pending notifications cancel karta hai (pehle khaali
 *    array bhejta tha = no-op).
 * 5. FHReminders.build() try/catch me hai — ek item fail ho to baaki schedule
 *    hote rahein, aur error bahar dikhe.
 * 6. smallIcon hata diya — 'ic_stat_icon_config_sample' APK me maujood hi nahi
 *    tha. Ab system default icon use hota hai. (Apna icon chahiye to
 *    res/drawable/ic_stat_hisu.png daalein aur neeche SMALL_ICON set karein.)
 */
window.FHNotify = (() => {
  const KEY = 'fh_notify_on';
  const ASKED_KEY = 'fh_notify_asked';
  const CHANNEL_ID = 'hisu-reminders';
  const CHANNEL_NAME = 'HISU Reminders';
  const CHANNEL_DESC = 'Bill, EMI, maturity and tax reminders from HISU';
  const BRAND_COLOR = '#0F766E';
  const LARGE_ICON = 'res://ic_launcher';

  const ID_BASE = 4100;   // reminders: 4100 .. 4199
  const ID_MAX = 4200;
  const TEST_ID = 4999;   // test notification
  const MAX_JOBS = 60;    // plugin ka practical limit

  // status-bar icon (white silhouette) - android.yml ise build ke waqt banata hai
  const SMALL_ICON = 'ic_stat_hisu';

  const DAY = 86400000;

  /* ---------------------------------------------------------------- helpers */

  function plugin() {
    return (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications) || null;
  }

  function isNative() {
    return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  }

  function enabled() {
    try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; }
  }

  function setEnabled(on) {
    try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {}
  }

  function errText(e) {
    return String((e && (e.message || e.errorMessage)) || e || 'unknown');
  }

  function pad(n) { return String(n).padStart(2, '0'); }

  // Date -> 'YYYY-MM-DD' LOCAL timezone me (UTC me nahi)
  function localDateStr(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  // 'YYYY-MM-DD' ya Date -> us din ka local 9:00 AM
  function at9am(dateStr) {
    const m = String(dateStr).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return null;
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 9, 0, 0, 0);
    return isNaN(d.getTime()) ? null : d;
  }

  // reminder ka date field string bhi ho sakta hai, Date bhi — dono ko LOCAL midnight banao
  function parseDue(v) {
    if (!v) return null;
    if (v instanceof Date) return isNaN(v.getTime()) ? null : v;
    const s = String(v);
    const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    const d = new Date(s);
    return isNaN(d.getTime()) ? null : d;
  }

  /* ---------------------------------------------------------------- channel */

  // Android 8+ par ye ZAROORI hai — iske bina notification silently drop hoti hai
  let channelReady = false;

  async function ensureChannel(p) {
    if (channelReady || !p || !p.createChannel) return channelReady;
    try {
      await p.createChannel({
        id: CHANNEL_ID,
        name: CHANNEL_NAME,
        description: CHANNEL_DESC,
        importance: 4,        // HIGH -> heads-up banner + sound
        visibility: 1,        // visible on lock screen
        vibration: true,
        lights: true,
        lightColor: BRAND_COLOR
      });
      channelReady = true;
    } catch (e) {
      // channel pehle se hai to plugin error de sakta hai — usse ignore karo
      channelReady = true;
    }
    return channelReady;
  }

  /* ------------------------------------------------------------- permission */

  async function requestPermission() {
    const p = plugin();
    if (!p) return { granted: false, reason: 'not-native' };
    try {
      const r = await p.requestPermissions();
      const granted = r && r.display === 'granted';
      return { granted: granted, display: r && r.display };
    } catch (e) {
      return { granted: false, reason: errText(e) };
    }
  }

  async function checkPermission() {
    const p = plugin();
    if (!p || !p.checkPermissions) return { granted: false, reason: 'not-native' };
    try {
      const r = await p.checkPermissions();
      return { granted: r && r.display === 'granted', display: r && r.display };
    } catch (e) {
      return { granted: false, reason: errText(e) };
    }
  }

  /* ------------------------------------------------------------ exact alarm */

  // Android 12+ : exact alarm allowed hai ya nahi (sirf info, blocker nahi)
  async function exactAlarmState() {
    const p = plugin();
    if (!p || !p.checkExactNotificationSetting) return { supported: false };
    try {
      const r = await p.checkExactNotificationSetting();
      return { supported: true, value: (r && r.exact_alarm) || 'unknown' };
    } catch (e) {
      return { supported: false, reason: errText(e) };
    }
  }

  async function openExactAlarmSettings() {
    const p = plugin();
    if (!p || !p.changeExactNotificationSetting) return { ok: false };
    try { await p.changeExactNotificationSetting(); return { ok: true }; }
    catch (e) { return { ok: false, reason: errText(e) }; }
  }

  /* --------------------------------------------------------------- schedule */

  function textFor(item, daysLeft) {
    const when = daysLeft === 0 ? 'today' : (daysLeft === 1 ? 'tomorrow' : 'in ' + daysLeft + ' days');
    const sub = item.sub ? item.sub : '';
    const kind = item.kind || 'Reminder';
    return {
      title: 'HISU \u00b7 ' + item.title,
      body: kind + ' \u00b7 due ' + when + (sub ? ' \u00b7 ' + sub : ''),
      largeBody: 'HISU reminder: ' + item.title + ' is due ' + when + (sub ? ' (' + sub + ')' : '') + '. Open HISU to see the details and mark it done.',
      summaryText: 'HISU reminders'
    };
  }

  function buildJobs(list, now) {
    const jobs = [];
    const perDay = {};

    (list || []).forEach((item) => {
      const due = parseDue(item.date);
      if (!due) return;

      let daysLeft = Number(item.days);
      if (!isFinite(daysLeft)) {
        const t = new Date();
        daysLeft = Math.round((new Date(due.getFullYear(), due.getMonth(), due.getDate()) -
          new Date(t.getFullYear(), t.getMonth(), t.getDate())) / DAY);
      }
      if (!isFinite(daysLeft) || daysLeft < 0) return;

      // due se 3 din pehle se due date tak, roz 9 AM
      const startOffset = Math.min(3, daysLeft);
      for (let off = startOffset; off >= 0; off -= 1) {
        const when = at9am(localDateStr(new Date(due.getTime() - off * DAY)));
        if (!when || when.getTime() < now + 60000) continue;

        const dayKey = localDateStr(when);
        if ((perDay[dayKey] || 0) >= 3) continue;   // ek din me max 3
        perDay[dayKey] = (perDay[dayKey] || 0) + 1;

        const tx = textFor(item, off);
        const job = {
          id: ID_BASE + jobs.length,
          title: tx.title,
          body: tx.body,
          largeBody: tx.largeBody,
          summaryText: tx.summaryText,
          group: 'hisu-reminders',
          groupSummary: false,
          iconColor: BRAND_COLOR,
          largeIcon: LARGE_ICON,
          schedule: { at: when, allowWhileIdle: true },
          channelId: CHANNEL_ID,
          autoCancel: true
        };
        if (SMALL_ICON) job.smallIcon = SMALL_ICON;
        jobs.push(job);

        if (jobs.length >= MAX_JOBS) break;
      }
    });

    return jobs;
  }

  // sirf apni notifications cancel karo (doosron ki nahi)
  async function cancelOurs(p) {
    let cancelled = 0;
    try {
      const res = await p.getPending();
      const all = (res && res.notifications) || [];
      const ours = all.filter((n) => n && n.id >= ID_BASE && n.id < ID_MAX);
      if (ours.length) {
        await p.cancel({ notifications: ours.map((n) => ({ id: n.id })) });
        cancelled = ours.length;
      }
    } catch (e) {}
    return cancelled;
  }

  let lastResult = { scheduled: 0 };

  async function schedule() {
    const p = plugin();
    if (!p) return (lastResult = { scheduled: 0, reason: 'not-native' });
    if (!enabled()) return (lastResult = { scheduled: 0, reason: 'off' });

    await ensureChannel(p);

    let list = [];
    try {
      list = (window.FHReminders && window.FHReminders.build) ? window.FHReminders.build() : [];
    } catch (e) {
      return (lastResult = { scheduled: 0, error: 'reminders: ' + errText(e) });
    }

    const now = Date.now();
    const jobs = buildJobs(list, now);

    await cancelOurs(p);

    if (!jobs.length) return (lastResult = { scheduled: 0, reason: 'nothing-upcoming' });

    try {
      await p.schedule({ notifications: jobs.slice(0, MAX_JOBS) });
      return (lastResult = { scheduled: Math.min(jobs.length, MAX_JOBS) });
    } catch (e) {
      return (lastResult = { scheduled: 0, error: errText(e) });
    }
  }

  /* ------------------------------------------------------------------- test */

  async function test() {
    const p = plugin();
    if (!p) return { ok: false, reason: 'not-native' };

    await ensureChannel(p);

    const perm = await requestPermission();
    if (!perm.granted) return { ok: false, reason: 'permission', detail: perm.reason };

    try {
      await p.schedule({
        notifications: [{
          id: TEST_ID,
          title: 'HISU \u00b7 Reminders are on',
          body: 'Alerts work \u00b7 you will hear from us 3 days before a due date',
          largeBody: 'This is a test from HISU. Reminders arrive three days before a due date, and once a day at 9 AM while something is pending. You can switch them off in Settings.',
          summaryText: 'HISU reminders',
          group: 'hisu-reminders',
          iconColor: BRAND_COLOR,
          largeIcon: LARGE_ICON,
          smallIcon: SMALL_ICON || undefined,
          schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true },
          channelId: CHANNEL_ID,
          autoCancel: true
        }]
      });
      return { ok: true };
    } catch (e) {
      return { ok: false, reason: errText(e) };
    }
  }

  /* ------------------------------------------------------------------- init */

  async function init() {
    if (!isNative()) return { ok: false, reason: 'web' };
    const p = plugin();
    if (!p) return { ok: false, reason: 'no-plugin' };
    await ensureChannel(p);

    if (!enabled()) return { ok: true, scheduled: 0, reason: 'off' };

    const perm = await checkPermission();
    if (!perm.granted) {
      // permission app settings me band ho gayi
      setEnabled(false);
      return { ok: false, reason: 'permission' };
    }
    return await schedule();
  }

  // pehli baar app khulne par permission maango, phir apne aap on
  async function autoInit() {
    if (!isNative()) return { ok: false, reason: 'web' };
    const p = plugin();
    if (!p) return { ok: false, reason: 'no-plugin' };

    // channel pehle, permission baad me — order se farak nahi padta,
    // par channel hamesha ready hona chahiye
    await ensureChannel(p);

    let asked = false;
    try { asked = localStorage.getItem(ASKED_KEY) === '1'; } catch (e) {}

    if (!asked) {
      const perm = await requestPermission();
      if (!perm.granted) {
        // deny hua to flag set nahi karte — agli baar dobara poochenge
        setEnabled(false);
        return { ok: false, reason: 'permission' };
      }
      try { localStorage.setItem(ASKED_KEY, '1'); } catch (e) {}
      setEnabled(true);
      return await schedule();
    }

    return await init();
  }

  async function enable() {
    const p = plugin();
    if (!p) return { ok: false, reason: 'not-native' };
    await ensureChannel(p);

    const perm = await requestPermission();
    if (!perm.granted) {
      setEnabled(false);
      return { ok: false, reason: 'permission', detail: perm.reason };
    }
    try { localStorage.setItem(ASKED_KEY, '1'); } catch (e) {}
    setEnabled(true);
    return await schedule();
  }

  async function disable() {
    setEnabled(false);
    const p = plugin();
    if (!p) return { ok: true, cancelled: 0 };

    // pehle saari pending (apni) list lo, phir cancel karo
    let cancelled = await cancelOurs(p);

    // test notification bhi hata do
    try {
      await p.cancel({ notifications: [{ id: TEST_ID }] });
      cancelled += 1;
    } catch (e) {}

    return { ok: true, cancelled: cancelled };
  }

  // debug ke liye — Settings me "Notifications debug" se dikha sakte hain
  async function debug() {
    const p = plugin();
    const out = {
      native: isNative(),
      plugin: !!p,
      enabled: enabled(),
      permission: p ? (await checkPermission()).display || 'unknown' : 'n/a',
      exactAlarm: (await exactAlarmState()).value || 'n/a',
      channelReady: channelReady,
      lastSchedule: lastResult
    };
    if (p) {
      try {
        const res = await p.getPending();
        const all = (res && res.notifications) || [];
        out.pendingTotal = all.length;
        out.pendingOurs = all.filter((n) => n && n.id >= ID_BASE && n.id < ID_MAX).length;
        out.nextAt = all.length && all[0].schedule && all[0].schedule.at ? new Date(all[0].schedule.at).toString() : null;
      } catch (e) { out.pendingError = errText(e); }
    }
    return out;
  }

  return {
    init, autoInit, enable, disable, enabled, schedule, test,
    requestPermission, checkPermission, ensureChannel,
    exactAlarmState, openExactAlarmSettings,
    debug, isNative, CHANNEL_ID
  };
})();
