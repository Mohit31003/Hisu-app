/* js/registry.js */
(() => {
  const tools = [];

  window.FHRegisterTool = function FHRegisterTool(def) {
    if (!def || !def.id || typeof def.calc !== 'function') return;
    const idx = tools.findIndex((t) => t.id === def.id);
    const normalized = {
      rank: typeof def.rank === 'number' ? def.rank : 999,
      category: def.category || 'General',
      shortLabel: def.shortLabel || def.name,
      keywords: Array.isArray(def.keywords) ? def.keywords : [],
      defaultPinned: Boolean(def.defaultPinned),
      isNew: Boolean(def.isNew),
      ratesNeeded: Boolean(def.ratesNeeded),
      ...def
    };
    if (idx >= 0) tools[idx] = normalized;
    else tools.push(normalized);
    tools.sort((a, b) => a.rank - b.rank);
  };

  window.FHRegistry = tools;
})();