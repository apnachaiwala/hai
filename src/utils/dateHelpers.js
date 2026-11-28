// All dates are plain 'YYYY-MM-DD' strings. They sort correctly as text,
// so comparisons work across month and year boundaries.
export const pad = (n) => String(n).padStart(2, '0');
export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseISO = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const startOfWeek = (d) => addDays(d, -((d.getDay() + 6) % 7)); // Monday
// Today in Indian time (Asia/Kolkata), whatever the device timezone is.
export const todayISO = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
export const monthKey = (iso) => iso.slice(0, 7);

export const FILTERS = [
  ['today', 'Today'], ['yesterday', 'Yesterday'], ['dayBefore', 'Day Before Yesterday'], ['last7', 'Last 7 Days'],
  ['thisWeek', 'This Week'], ['lastWeek', 'Last Week'], ['thisMonth', 'This Month'], ['lastMonth', 'Last Month'],
  ['custom', 'Custom Range'], ['all', 'All Time'],
];

export function getRange(key, custom = {}) {
  const t = parseISO(todayISO());
  switch (key) {
    case 'today': return { start: toISO(t), end: toISO(t) };
    case 'yesterday': { const y = toISO(addDays(t, -1)); return { start: y, end: y }; }
    case 'dayBefore': { const y = toISO(addDays(t, -2)); return { start: y, end: y }; }
    case 'lastWeek': { const w = addDays(startOfWeek(t), -7); return { start: toISO(w), end: toISO(addDays(w, 6)) }; }
    case 'last7': return { start: toISO(addDays(t, -6)), end: toISO(t) };
    case 'thisWeek': return { start: toISO(startOfWeek(t)), end: toISO(addDays(startOfWeek(t), 6)) };
    case 'thisMonth': return { start: toISO(new Date(t.getFullYear(), t.getMonth(), 1)), end: toISO(new Date(t.getFullYear(), t.getMonth() + 1, 0)) };
    case 'lastMonth': return { start: toISO(new Date(t.getFullYear(), t.getMonth() - 1, 1)), end: toISO(new Date(t.getFullYear(), t.getMonth(), 0)) };
    case 'custom': return { start: custom.start || null, end: custom.end || null };
    default: return { start: null, end: null };
  }
}

export const inRange = (iso, { start, end }) => (!start || iso >= start) && (!end || iso <= end);

export function eachDay(startISO, endISO) {
  const out = [];
  for (let d = parseISO(startISO), e = parseISO(endISO); d <= e; d = addDays(d, 1)) out.push(toISO(d));
  return out;
}

export const fmtDate = (iso) =>
  parseISO(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
export const fmtShort = (iso) => parseISO(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
export const fmtMonth = (key) => parseISO(`${key}-01`).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
