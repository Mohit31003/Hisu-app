/* js/market.js — offline market holdings: CSV import only */
window.FHMarket = (() => {
  function parseCsv(text) {
    const rows = [];
    String(text || '').split(/\r?\n/).forEach((line) => {
      const l = line.trim();
      if (!l) return;
      const parts = l.split(',').map((p) => p.trim().replace(/^"|"$/g, ''));
      if (parts.length < 4) return;
      const qty = Number(parts[1]);
      const avg = Number(parts[2]);
      const cur = Number(parts[3]) || avg;
      if (!parts[0] || !(qty > 0) || !(avg > 0)) return;
      rows.push({ name: parts[0], qty, avg, cur });
    });
    return rows;
  }

  function importCsv(text) {
    const rows = parseCsv(text);
    rows.forEach((r, i) => {
      window.FHStore.saveInstrument({
        id: 'mk-' + Date.now() + '-' + i,
        type: 'stock',
        nickname: r.name,
        qty: r.qty,
        avgPrice: r.avg,
        currentPrice: r.cur,
        priceAsOf: new Date().toISOString().slice(0, 10)
      });
    });
    return rows.length;
  }

  return { parseCsv, importCsv };
})();
