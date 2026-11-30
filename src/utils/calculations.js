import { eachDay, toISO, parseISO, startOfWeek, monthKey, todayISO, fmtShort, fmtMonth } from './dateHelpers';

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

// An expense record is a BILL: { id, date, employee, price (= bill grand total), receipt, items: [{ product, quantity, unit, rate, amount }] }.
// Old single-product rows are bills with exactly one item. Overall / daily / weekly / monthly / employee reports add up
// bill.price once per bill; product-wise reports add up the individual item amounts.
export const sum = (list) => list.reduce((s, e) => s + e.price, 0);

export function makeBill({ id, billId = '', rowNumber, date, employee, items, receipt = '', total }) {
  const clean = items.map((i) => {
    const quantity = Number(i.quantity) || 0, rate = Number(i.rate) || 0;
    return { product: String(i.product || '').trim(), quantity, unit: String(i.unit || ''), rate, amount: i.amount != null ? Number(i.amount) || 0 : round2(quantity * rate) };
  });
  return {
    id, billId, rowNumber, date, employee, items: clean,
    product: clean.map((i) => i.product).join(', '),            // used by search and old screens
    quantity: clean.length === 1 ? clean[0].quantity : clean.length,
    unit: clean.length === 1 ? clean[0].unit : '',
    price: total != null ? Number(total) || 0 : round2(clean.reduce((t, i) => t + i.amount, 0)),
    receipt,
  };
}
// Items of a record (records without items, e.g. old demo rows, count as one item).
export const itemsOf = (e) => (Array.isArray(e.items) && e.items.length ? e.items : [{ product: e.product, quantity: e.quantity, unit: '', rate: 0, amount: e.price }]);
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

// Product-wise = individual ITEM amounts (never the bill total).
export const byProduct = (l) =>
  group(l.flatMap((e) => itemsOf(e).map((i) => ({ ...e, product: i.product, price: i.amount }))), (e) => e.product.trim().toLowerCase(), (k) => title(k))
    .sort((a, b) => b.value - a.value);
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
// One CSV row per product item. "bill total" is filled only on the FIRST row of each bill, so adding up that column
// gives the correct overall expense (the bill total is never repeated).
export function toCSV(list) {
  const head = ['bill id', 'date', 'employee name', 'product name', 'quantity', 'unit', 'rate', 'item amount', 'bill total', 'receipt'];
  const rows = [];
  list.forEach((e) => {
    itemsOf(e).forEach((i, n) => rows.push([e.billId || e.id, e.date, e.employee, i.product, i.quantity, i.unit, i.rate, i.amount, n === 0 ? e.price : '', e.receipt]));
  });
  return [head, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n');
}