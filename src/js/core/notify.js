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

  // reminders se notification schedule karo (bill due, EMI, maturity)
  async function schedule() {
    const p = plugin();
    if (!p || !enabled()) return { scheduled: 0 };
    const list = (window.FHReminders && window.FHReminders.build) ? window.FHReminders.build() : [];
    const now = Date.now();
    const pending = [];

    list.forEach((item, i) => {
      const when = at9am(item.date || item.dueDate || '');
      if (!when || when.getTime() < now) return;
      pending.push({
        id: ID_BASE + i,
        title: item.title || 'HISU reminder',
        body: item.body || 'A payment or deadline is coming up. Open HISU to check.',
        schedule: { at: when, allowWhileIdle: true },
        smallIcon: 'ic_stat_icon_config_sample',
        channelId: 'hisu-reminders'
      });
    });

    try { await p.cancel({ notifications: pending.map((x) => ({ id: x.id })) }); } catch (e) {}
    if (!pending.length) return { scheduled: 0 };
    try {
      await p.schedule({ notifications: pending.slice(0, 20) });
      return { scheduled: Math.min(pending.length, 20) };
    } catch (e) {
      return { scheduled: 0, error: String(e && e.message || e) };
    }
  }

  // pehli baar app khulne par permission maango, phir apne aap on
  async function autoInit() {
    if (!isNative()) return { ok: false, reason: 'web' };
    let asked = false;
    try { asked = localStorage.getItem('fh_notify_asked') === '1'; } catch (e) {}
    if (!asked) {
      const perm = await requestPermission();
      try { localStorage.setItem('fh_notify_asked', '1'); } catch (e) {}
      if (!perm.granted) { setEnabled(false); return { ok: false, reason: 'permission' }; }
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

  return { init, autoInit, enable, disable, enabled, schedule, requestPermission, isNative };
})();
