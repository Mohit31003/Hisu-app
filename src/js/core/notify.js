/* js/core/notify.js — phone notifications (Capacitor LocalNotifications) */
window.FHNotify = (() => {
  const KEY = 'fh_notify_on';
  const ID_BASE = 4100;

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

  async function requestPermission() {
    const p = plugin();
    if (!p) return { granted: false, reason: 'not-native' };
    try {
      const r = await p.requestPermissions();
      return { granted: r.display === 'granted', display: r.display };
    } catch (e) {
      return { granted: false, reason: String(e && e.message || e) };
    }
  }

  function at9am(dateStr) {
    const d = new Date(dateStr + 'T09:00:00');
    return isNaN(d) ? null : d;
  }

  // reminder se English notification text
  function textFor(item, daysLeft) {
    const when = daysLeft === 0 ? 'today' : (daysLeft === 1 ? 'tomorrow' : 'in ' + daysLeft + ' days');
    const sub = item.sub ? ' (' + item.sub + ')' : '';
    return {
      title: item.title + ' — ' + when,
      body: 'Open HISU to check the details' + sub + '.'
    };
  }

  // 3 din pehle se, roz ek baar, 9 AM — max 3 per din
  async function schedule() {
    const p = plugin();
    if (!p || !enabled()) return { scheduled: 0 };
    const list = (window.FHReminders && window.FHReminders.build) ? window.FHReminders.build() : [];
    const now = Date.now();
    const jobs = [];
    const perDay = {};

    list.forEach((item) => {
      const due = item.date ? new Date(item.date) : null;
      if (!due || isNaN(due.getTime())) return;
      const daysLeft = Number(item.days);
      if (!isFinite(daysLeft) || daysLeft < 0) return;
      // due se 3 din pehle se due date tak, har din 9 AM
      const startOffset = Math.min(3, daysLeft);
      for (let off = startOffset; off >= 0; off -= 1) {
        const when = at9am(new Date(due.getTime() - off * 86400000).toISOString().slice(0, 10));
        if (!when || when.getTime() < now + 60000) continue;
        const dayKey = when.toISOString().slice(0, 10);
        if ((perDay[dayKey] || 0) >= 3) continue;   // ek din me max 3
        perDay[dayKey] = (perDay[dayKey] || 0) + 1;
        const tx = textFor(item, off);
        jobs.push({
          id: ID_BASE + jobs.length,
          title: tx.title,
          body: tx.body,
          schedule: { at: when, allowWhileIdle: true },
          channelId: 'hisu-reminders',
          smallIcon: 'ic_stat_icon_config_sample'
        });
      }
    });

    // purane cancel karo, naye lagao
    try {
      const pending = await p.getPending();
      if (pending && pending.notifications && pending.notifications.length) {
        await p.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
      }
    } catch (e) {}

    if (!jobs.length) return { scheduled: 0 };
    try {
      await p.schedule({ notifications: jobs.slice(0, 60) });
      return { scheduled: Math.min(jobs.length, 60) };
    } catch (e) {
      return { scheduled: 0, error: String(e && e.message || e) };
    }
  }

  // Settings se test notification (5 second me)
  async function test() {
    const p = plugin();
    if (!p) return { ok: false, reason: 'not-native' };
    const perm = await requestPermission();
    if (!perm.granted) return { ok: false, reason: 'permission' };
    try {
      await p.schedule({
        notifications: [{
          id: ID_BASE + 900,
          title: 'HISU test notification',
          body: 'Reminders work. You will get one alert a day, 3 days before a due date.',
          schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true },
          channelId: 'hisu-reminders'
        }]
      });
      return { ok: true };
    } catch (e) {
      return { ok: false, reason: String(e && e.message || e) };
    }
  }

  // pehli baar app khulne par permission maango, phir apne aap on
  async function autoInit() {
    if (!isNative()) return { ok: false, reason: 'web' };
    let asked = false;
    try { asked = localStorage.getItem('fh_notify_asked') === '1'; } catch (e) {}
    if (!asked) {
      const perm = await requestPermission();
      if (!perm.granted) {
        // deny hua to flag set nahi karte — agli baar dobara poochenge
        setEnabled(false);
        return { ok: false, reason: 'permission' };
      }
      try { localStorage.setItem('fh_notify_asked', '1'); } catch (e) {}
      setEnabled(true);
      return await schedule();
    }
    return await init();
  }

  async function init() {
    if (!isNative()) return { ok: false, reason: 'web' };
    if (!enabled()) return { ok: true, scheduled: 0 };
    const perm = await requestPermission();
    if (!perm.granted) return { ok: false, reason: 'permission' };
    return await schedule();
  }

  async function enable() {
    setEnabled(true);
    const perm = await requestPermission();
    if (!perm.granted) { setEnabled(false); return { ok: false, reason: 'permission' }; }
    return await schedule();
  }

  function disable() {
    setEnabled(false);
    const p = plugin();
    if (p) { try { p.cancel({ notifications: [] }); } catch (e) {} }
    return { ok: true };
  }

  return { init, autoInit, enable, disable, enabled, schedule, test, requestPermission, isNative };
})();
