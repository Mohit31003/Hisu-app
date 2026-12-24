/* js/core/dialog.js — in-app prompt/confirm (Android WebView me window.prompt kaam nahi karta) */
window.FHDialog = (() => {
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));

  function shell(inner) {
    const old = document.getElementById('fhDialog');
    if (old) old.remove();
    const d = document.createElement('div');
    d.id = 'fhDialog';
    d.className = 'fh-dialog-back';
    d.innerHTML = `<div class="fh-dialog">${inner}</div>`;
    document.body.appendChild(d);
    return d;
  }

  function prompt(message, def) {
    return new Promise((resolve) => {
      const d = shell(`
        <div class="fh-dialog-msg">${esc(message)}</div>
        <input id="fhDialogInput" class="fh-dialog-input" type="text" value="${esc(def == null ? '' : def)}" />
        <div class="fh-dialog-btns">
          <button type="button" class="fh-dialog-btn" id="fhDialogCancel">Cancel</button>
          <button type="button" class="fh-dialog-btn primary" id="fhDialogOk">OK</button>
        </div>`);
      const input = d.querySelector('#fhDialogInput');
      const done = (v) => { d.remove(); resolve(v); };
      d.querySelector('#fhDialogOk').addEventListener('click', () => done(input.value));
      d.querySelector('#fhDialogCancel').addEventListener('click', () => done(null));
      d.addEventListener('click', (e) => { if (e.target === d) done(null); });
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') done(input.value); });
      setTimeout(() => { try { input.focus(); input.select(); } catch (e) {} }, 60);
    });
  }

  function confirm(message, okLabel, cancelLabel) {
    return new Promise((resolve) => {
      const d = shell(`
        <div class="fh-dialog-msg">${esc(message)}</div>
        <div class="fh-dialog-btns">
          <button type="button" class="fh-dialog-btn" id="fhDialogCancel">${esc(cancelLabel || 'Cancel')}</button>
          <button type="button" class="fh-dialog-btn primary" id="fhDialogOk">${esc(okLabel || 'OK')}</button>
        </div>`);
      const done = (v) => { d.remove(); resolve(v); };
      d.querySelector('#fhDialogOk').addEventListener('click', () => done(true));
      d.querySelector('#fhDialogCancel').addEventListener('click', () => done(false));
      d.addEventListener('click', (e) => { if (e.target === d) done(false); });
    });
  }

  // external link: native me Browser plugin, warna window.open, warna same tab
  async function openLink(url) {
    if (!url) return;
    try {
      const B = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Browser;
      if (B && B.open) { await B.open({ url }); return; }
    } catch (e) {}
    try {
      const w = window.open(url, '_blank', 'noopener');
      if (w) return;
    } catch (e) {}
    try { window.location.href = url; } catch (e) {}
  }

  return { prompt, confirm, openLink };
})();
