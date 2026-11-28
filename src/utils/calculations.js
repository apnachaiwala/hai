import { eachDay, toISO, parseISO, startOfWeek, monthKey, todayISO, fmtShort, fmtMonth } from './dateHelpers';

export const sum = (list) => list.reduce((s, e) => s + e.price, 0);
const title = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function group(list, keyFn, labelFn) {
  const m = new Map();
  list.forEach((e) => {
    const k = keyFn(e);
    const cur = m.get(k) || { key: k, name: labelFn(k, e), value: 0, count: 0 };
    cur.value += e.price; cur.count += 1;
    m.set(k, cur);
  });
  return [...m.values()];
}

export const byProduct = (l) =>
  group(l, (e) => e.product.trim().toLowerCase(), (k) => title(k)).sort((a, b) => b.value - a.value);
export const byEmployee = (l) =>
  group(l, (e) => e.employee.trim().toLowerCase(), (k, e) => e.employee.trim()).sort((a, b) => b.value - a.value);
export const byMonth = (l) =>
  group(l, (e) => monthKey(e.date), (k) => fmtMonth(k)).sort((a, b) => a.key.localeCompare(b.key));
export const byWeek = (l) =>
  group(l, (e) => toISO(startOfWeek(new Date(e.date + 'T00:00:00'))), (k) => 'Week of ' + fmtShort(k))
    .sort((a, b) => a.key.localeCompare(b.key));

// Daily totals; fills days with no expenses as 0 so the chart has no gaps.
export function byDay(list, range) {
  if (!list.length) return [];
  const dates = list.map((e) => e.date).sort();
  const start = range.start || dates[0];
  let end = range.end ? (range.end > todayISO() ? todayISO() : range.end) : dates[dates.length - 1];
  if (end < start) end = start;
  const totals = {};
  list.forEach((e) => { totals[e.date] = (totals[e.date] || 0) + e.price; });
  return eachDay(start, end).map((d) => ({ key: d, name: fmtShort(d), value: totals[d] || 0 }));
}

export function periodTotals(all) {
  const t = parseISO(todayISO());
  const today = toISO(t);
  const ws = toISO(startOfWeek(t));
  const ms = toISO(new Date(t.getFullYear(), t.getMonth(), 1));
  return {
    today: sum(all.filter((e) => e.date === today)),
    week: sum(all.filter((e) => e.date >= ws && e.date <= today)),
    month: sum(all.filter((e) => e.date >= ms && e.date <= today)),
  };
}

export function avgPerDay(list, range) {
  if (!list.length) return 0;
  const dates = list.map((e) => e.date).sort();
  const start = range.start || dates[0];
  const end = range.end && range.end < todayISO() ? range.end : todayISO();
  const days = Math.max(1, eachDay(start, end < start ? start : end).length);
  return sum(list) / days;
}

const csvCell = (v) => {
  let s = String(v ?? '');
  if (/^[=+\-@]/.test(s)) s = "'" + s; // stop spreadsheet formula injection
  return `"${s.replace(/"/g, '""')}"`;
};
export function toCSV(list) {
  const head = ['date', 'employee name', 'product name', 'leter/kg', 'price', 'receipt'];
  const rows = list.map((e) => [e.date, e.employee, e.product, e.quantity, e.price, e.receipt]);
  return [head, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n');
}
