/* js/core/save-file.js — device par file save/share (Capacitor + web fallback) */
window.FHSaveFile = (() => {
  const isNative = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());

  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onloadend = () => resolve(String(r.result).split(',')[1] || '');
      r.onerror = reject;
      r.readAsDataURL(blob);
    });
  }

  function webDownload(name, blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  // file ko device me save karo (native: Documents/HISU + share sheet)
  async function save(name, blob) {
    if (!isNative()) {
      webDownload(name, blob);
      return { ok: true, where: 'download' };
    }

    // 1) cache me likho, phir share sheet kholo — user khud jagah chunta hai
    //    (Android 11+ par Documents folder app ke andar chala jata hai)
    try {
      const { Filesystem, Share } = window.Capacitor.Plugins;
      const b64 = await blobToBase64(blob);
      const w = await Filesystem.writeFile({
        path: name,
        data: b64,
        directory: 'CACHE',
        recursive: true
      });
      await Share.share({ title: name, url: w.uri, dialogTitle: 'Save or share' });
      return { ok: true, where: 'share' };
    } catch (e) {
      // 2) share fail — Documents me likhne ki koshish
      try {
        const { Filesystem } = window.Capacitor.Plugins;
        const b64 = await blobToBase64(blob);
        const res = await Filesystem.writeFile({
          path: 'HISU/' + name,
          data: b64,
          directory: 'DOCUMENTS',
          recursive: true
        });
        return { ok: true, where: 'documents', uri: res && res.uri };
      } catch (e2) {
        // 3) last resort — browser download
        try { webDownload(name, blob); return { ok: true, where: 'download' }; }
        catch (e3) { return { ok: false, error: String((e2 && e2.message) || e) }; }
      }
    }
  }

  // share sheet kholo (image/text) — native par plugin, web par navigator.share
  async function shareFile(name, blob, mime, title) {
    const file = new File([blob], name, { type: mime });
    if (isNative()) {
      try {
        const { Share, Filesystem } = window.Capacitor.Plugins;
        const b64 = await blobToBase64(blob);
        const w = await Filesystem.writeFile({
          path: name,
          data: b64,
          directory: 'CACHE',
          recursive: true
        });
        await Share.share({ title: title || 'HISU', url: w.uri, dialogTitle: title || 'HISU' });
        return { ok: true, where: 'share' };
      } catch (e) {
        return await save(name, blob);
      }
    }
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: title || 'HISU' });
        return { ok: true, where: 'share' };
      } catch (e) {
        if (e && e.name === 'AbortError') return { ok: false, cancelled: true };
      }
    }
    webDownload(name, blob);
    return { ok: true, where: 'download' };
  }

  // text share (app share ke liye)
  async function shareText(text, title) {
    if (isNative()) {
      try {
        const { Share } = window.Capacitor.Plugins;
        await Share.share({ title: title || 'HISU', text, dialogTitle: title || 'HISU' });
        return { ok: true, where: 'share' };
      } catch (e) {
        /* fallback niche */
      }
    }
    if (navigator.share) {
      try {
        await navigator.share({ title: title || 'HISU', text });
        return { ok: true, where: 'share' };
      } catch (e) {
        if (e && e.name === 'AbortError') return { ok: false, cancelled: true };
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      return { ok: true, where: 'clipboard' };
    } catch (e) {
      return { ok: false, error: 'share-not-supported' };
    }
  }

  return { save, shareFile, shareText, isNative };
})();
