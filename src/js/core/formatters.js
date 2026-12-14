/* js/formatters.js */
window.FHFormat = (() => {
  const inr = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  });

  function money(num) {
    if (!Number.isFinite(num)) return '₹0';
    return inr.format(Math.round(num));
  }

  function compact(num) {
    const abs = Math.abs(num);
    if (abs >= 1e7) return `₹${(num / 1e7).toFixed(2)} Cr`;
    if (abs >= 1e5) return `₹${(num / 1e5).toFixed(2)} L`;
    return money(num);
  }

  return { money, compact };
})();