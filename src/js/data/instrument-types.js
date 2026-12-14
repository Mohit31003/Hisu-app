/* js/data/instrument-types.js */
window.FHInstrumentCategories = [
  { id: 'deposits', label: 'Bank deposits',    sub: 'FD, RD',                          color: '#0f766e', soft: '#e6f4f1' },
  { id: 'schemes',  label: 'Small savings',    sub: 'PPF, SSY, NSC, KVP, SCSS, MIS',    color: '#4f46e5', soft: '#eef0fd' },
  { id: 'market',   label: 'Market',           sub: 'Stocks, ETF, mutual funds',        color: '#2563eb', soft: '#eef3fa' },
  { id: 'property',    label: 'Property',      sub: 'Flat, house, land, plot',           color: '#b45309', soft: '#fdf3e6' },
  { id: 'commodities', label: 'Commodities',   sub: 'Gold, silver',                      color: '#ca8a04', soft: '#fdf6e3' },
  { id: 'cash',     label: 'Cash & bank',      sub: 'Savings account, cash in hand',    color: '#059669', soft: '#e7f6ef' }
];

window.FHInstrumentTypes = [
  { id: 'fd',   label: 'Fixed Deposit',     category: 'deposits', kind: 'lumpsum',   rateKey: 'savings.fd.rate',   defaultRate: 7.25, tenureYears: 3,  compounding: 4, amountLabel: 'Deposit amount' },
  { id: 'rd',   label: 'Recurring Deposit', category: 'deposits', kind: 'recurring', rateKey: 'savings.rd.rate',   defaultRate: 7.0,  tenureYears: 5,  amountLabel: 'Monthly deposit' },

  { id: 'ppf',  label: 'PPF',               category: 'schemes',  kind: 'yearly',    rateKey: 'savings.ppf.rate',  defaultRate: 7.1,  tenureYears: 15, amountLabel: 'Yearly deposit', locked: true },
  { id: 'ssy',  label: 'Sukanya Samriddhi', category: 'schemes',  kind: 'yearly',    rateKey: 'savings.ssy.rate',  defaultRate: 8.2,  tenureYears: 21, amountLabel: 'Yearly deposit', locked: true },
  { id: 'nsc',  label: 'NSC',               category: 'schemes',  kind: 'lumpsum',   rateKey: 'savings.nsc.rate',  defaultRate: 7.7,  tenureYears: 5,  compounding: 1, amountLabel: 'Deposit amount', locked: true },
  { id: 'kvp',  label: 'KVP',               category: 'schemes',  kind: 'lumpsum',   rateKey: 'savings.kvp.rate',  defaultRate: 7.5,  tenureYears: 10, compounding: 1, amountLabel: 'Deposit amount', locked: true },
  { id: 'scss', label: 'SCSS',              category: 'schemes',  kind: 'payout',    rateKey: 'savings.scss.rate', defaultRate: 8.2,  tenureYears: 5,  amountLabel: 'Deposit amount', locked: true },
  { id: 'mis',  label: 'Post Office MIS',   category: 'schemes',  kind: 'payout',    rateKey: 'savings.mis.rate',  defaultRate: 7.4,  tenureYears: 5,  amountLabel: 'Deposit amount', locked: true },

  { id: 'stock',       label: 'Stock',        category: 'market', kind: 'market', tenureYears: 0, amountLabel: 'Quantity' },
  { id: 'etf',         label: 'ETF',          category: 'market', kind: 'market', tenureYears: 0, amountLabel: 'Quantity' },
  { id: 'mutual-fund', label: 'Mutual fund',  category: 'market', kind: 'market', tenureYears: 0, amountLabel: 'Units' },

  { id: 'property',    label: 'Property',     category: 'property',    kind: 'manual', tenureYears: 0, amountLabel: 'Purchase value' },
  { id: 'other-asset', label: 'Other property', category: 'property',  kind: 'manual', tenureYears: 0, amountLabel: 'Purchase value' },
  { id: 'gold',        label: 'Gold',         category: 'commodities', kind: 'manual', tenureYears: 0, amountLabel: 'Purchase value' },
  { id: 'silver',      label: 'Silver',       category: 'commodities', kind: 'manual', tenureYears: 0, amountLabel: 'Purchase value' },

  { id: 'savings-account', label: 'Savings account', category: 'cash', kind: 'cash', tenureYears: 0, amountLabel: 'Balance' },
  { id: 'cash-in-hand',    label: 'Cash in hand',    category: 'cash', kind: 'cash', tenureYears: 0, amountLabel: 'Amount' }
];
