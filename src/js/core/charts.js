/* js/charts.js */
window.FHCharts = (() => {
  function donutSVG(segments) {
    const total = segments.reduce((s, x) => s + Math.max(0, x.value), 0);
    if (total <= 0) return '';
    const r = 42;
    const c = 2 * Math.PI * r;
    let offset = 0;

    const circles = segments.map((seg) => {
      const frac = Math.max(0, seg.value) / total;
      const len = frac * c;
      const el = `<circle cx="54" cy="54" r="${r}" fill="none" stroke="${seg.color}" stroke-width="14" stroke-dasharray="${len} ${c}" stroke-dashoffset="${-offset}" transform="rotate(-90 54 54)"/>`;
      offset += len;
      return el;
    }).join('');

    const legend = segments.map((seg) => `
      <div style="display:flex;align-items:center;gap:6px;font-size:0.8rem;">
        <span style="width:10px;height:10px;border-radius:50%;background:${seg.color};display:inline-block;"></span>
        <span>${seg.label}: <strong>${window.FHFormat.compact(seg.value)}</strong></span>
      </div>
    `).join('');

    return `
      <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;">
        <svg width="108" height="108" viewBox="0 0 108 108">${circles}</svg>
        <div style="display:flex;flex-direction:column;gap:6px;">${legend}</div>
      </div>
    `;
  }

  return { donutSVG };
})();