export const pad = (n) => String(n).padStart(2, '0');
export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => ymd(new Date());
export const parseDate = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (s, n) => {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return ymd(d);
};
export const diffDays = (a, b) => Math.round((parseDate(a) - parseDate(b)) / 864e5);
export const addMonths = (s, n) => {
  const d = parseDate(s);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + n);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, last));
  return ymd(d);
};
export const monthKey = (s) => s.slice(0, 7);
export const shiftMonth = (k, n) => addMonths(`${k}-01`, n).slice(0, 7);
export const monthLabel = (k, short = false) =>
  parseDate(`${k}-01`).toLocaleDateString('en-US', short ? { month: 'short' } : { month: 'long', year: 'numeric' });
export const fmtDate = (s) =>
  parseDate(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
export const daysInMonth = (k) => {
  const [y, m] = k.split('-').map(Number);
  return new Date(y, m, 0).getDate();
};

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
export const sum = (arr, f = (x) => x.amount) => arr.reduce((s, x) => s + f(x), 0);
export const pct = (n) => `${Math.round(n)}%`;
export const compactNum = (n) =>
  new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
export const toNumber = (v) => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : NaN;
};
export const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '');

export function formatMoney(n, currency = 'PKR', compact = false) {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: currency === 'PKR' ? 0 : 2,
      ...(compact ? { notation: 'compact' } : {}),
    }).format(n);
  } catch {
    return `${currency} ${Math.round(n)}`;
  }
}

export const csvCell = (v) => {
  const s = v == null ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export const toCSV = (rows) => rows.map((r) => r.map(csvCell).join(',')).join('\n');
