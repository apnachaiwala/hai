// Business rules for the demo mode (mirror of what Code.gs does on the server) + profit maths used by the UI.
import { inRange, eachDay, fmtShort, fmtMonth, monthKey, todayISO } from './dateHelpers';

export const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const sum = (l, f) => l.reduce((s, x) => s + f(x), 0);
const pad = (n) => String(n).padStart(4, '0');
export const isLow = (p) => p.trackStock && p.stock < p.minStock;

export function upsertProduct(st, p) {
  const prod = { trackStock: true, description: '', image: '', ...p, name: p.name.trim() };
  if (st.products.some((x) => x.id !== p.id && x.name.toLowerCase() === prod.name.toLowerCase())) throw new Error('A product with this name already exists.');
  if (p.id) {
    const old = st.inventory.find((i) => i.productId === p.id);
    const avg = !old || old.basis === 'opening' ? prod.purchasePrice : old.avgCost;
    return {
      ...st,
      products: st.products.map((x) => (x.id === p.id ? prod : x)),
      inventory: st.inventory.map((i) => (i.productId === p.id ? { ...i, productName: prod.name, qty: prod.stock, avgCost: avg, value: prod.stock * avg } : i)),
    };
  }
  const id = 'P' + pad(st.products.length + 1 + Math.floor(Math.random() * 1000));
  return {
    ...st,
    products: [...st.products, { ...prod, id }],
    inventory: [...st.inventory, { productId: id, productName: prod.name, qty: prod.stock, avgCost: prod.purchasePrice, value: prod.stock * prod.purchasePrice, basis: 'opening' }],
  };
}
export const removeProduct = (st, id) => ({ ...st, products: st.products.filter((p) => p.id !== id), inventory: st.inventory.filter((i) => i.productId !== id) });

// Weighted average cost: new avg = (old qty x old avg + new qty x new price) / (old qty + new qty)
export function applyPurchase(st, p) {
  const prod = st.products.find((x) => x.id === p.productId);
  const inv = st.inventory.find((i) => i.productId === p.productId);
  if (!prod || !inv) throw new Error('Product not found.');
  const on = Math.max(inv.qty, 0);
  const avg = (on * inv.avgCost + p.quantity * p.unitPrice) / (on + p.quantity);
  const qty = r2(inv.qty + p.quantity);
  return {
    ...st,
    products: st.products.map((x) => (x.id === prod.id ? { ...x, stock: qty, purchasePrice: p.unitPrice } : x)),
    inventory: st.inventory.map((i) => (i.productId === prod.id ? { ...i, qty, avgCost: avg, value: qty * avg, basis: 'purchases' } : i)),
    purchases: [{ id: p.id || 'PU' + pad(st.purchases.length + 1), date: p.date, productId: prod.id, productName: prod.name, quantity: p.quantity,
      unitPrice: p.unitPrice, total: r2(p.quantity * p.unitPrice), supplier: p.supplier || '', receipt: p.receipt || '' }, ...st.purchases],
  };
}

export function applySale(st, s, allowNegative = false) {
  const prod = st.products.find((x) => x.id === s.productId);
  if (!prod) throw new Error('Product not found.');
  let price = prod.sellingPrice, override = false;
  if (s.unitPrice !== undefined && s.unitPrice !== '' && Math.abs(Number(s.unitPrice) - price) > 0.001) { price = Number(s.unitPrice); override = true; }
  let cogsUnit = 0, basis = 'untracked', stockOverride = false, products = st.products, inventory = st.inventory;
  if (prod.trackStock) {
    const inv = st.inventory.find((i) => i.productId === prod.id);
    if (s.quantity > inv.qty) {
      if (!allowNegative) throw new Error(`Only ${inv.qty} ${prod.unit} in stock. Admin approval is needed to sell more.`);
      stockOverride = true;
    }
    cogsUnit = inv.avgCost;
    basis = inv.basis === 'purchases' ? 'purchase' : cogsUnit > 0 ? 'opening' : 'none';
    const qty = r2(inv.qty - s.quantity);
    products = st.products.map((x) => (x.id === prod.id ? { ...x, stock: qty } : x));
    inventory = st.inventory.map((i) => (i.productId === prod.id ? { ...i, qty, value: qty * cogsUnit } : i));
  }
  return {
    ...st, products, inventory,
    sales: [{ id: s.id || 'S' + pad(st.sales.length + 1), date: s.date, productId: prod.id, productName: prod.name, quantity: s.quantity, unitPrice: price,
      total: r2(s.quantity * price), payment: s.payment || 'Cash', employee: s.employee || '', priceOverride: override, cogsUnit, cogs: r2(s.quantity * cogsUnit),
      costBasis: basis, stockOverride }, ...st.sales],
  };
}

// ---- multi-product transactions (demo mode mirrors Code.gs: all lines are checked, nothing is saved if one line fails) ----
// bill = { date, payment, employee, items: [{ productId, quantity, unitPrice }] }
export function applySaleBill(st, bill, allowNegative = false) {
  if (!bill.items.length) throw new Error('Add at least one product.');
  const billId = 'SB' + pad(new Set(st.sales.map((s) => s.billId || s.id)).size + 1);
  let next = st;
  bill.items.forEach((it) => {
    next = applySale(next, { date: bill.date, productId: it.productId, quantity: it.quantity, unitPrice: it.unitPrice, payment: bill.payment, employee: bill.employee }, allowNegative);
    const prod = next.products.find((x) => x.id === it.productId);
    next = { ...next, sales: [{ ...next.sales[0], billId, unit: prod.unit }, ...next.sales.slice(1)] };
  });
  return next;
}
// bill = { date, supplier, receipt, items: [{ productId, quantity, unitPrice }] }
export function applyPurchaseBill(st, bill) {
  if (!bill.items.length) throw new Error('Add at least one product.');
  const billId = 'PB' + pad(new Set(st.purchases.map((p) => p.billId || p.id)).size + 1);
  let next = st;
  bill.items.forEach((it) => {
    next = applyPurchase(next, { date: bill.date, productId: it.productId, quantity: it.quantity, unitPrice: it.unitPrice, supplier: bill.supplier, receipt: bill.receipt });
    const prod = next.products.find((x) => x.id === it.productId);
    next = { ...next, purchases: [{ ...next.purchases[0], billId, unit: prod.unit }, ...next.purchases.slice(1)] };
  });
  return next;
}
// Group product lines into transactions (lines without a bill id, e.g. old records, are one-line transactions).
// The transaction total is the sum of its lines, so nothing is counted twice.
export function groupLines(lines) {
  const m = new Map();
  lines.forEach((l) => {
    const k = l.billId || l.id;
    const g = m.get(k) || { id: k, date: l.date, employee: l.employee || '', payment: l.payment || '', supplier: l.supplier || '', receipt: l.receipt || '', items: [], total: 0 };
    g.items.push(l); g.total = r2(g.total + l.total);
    m.set(k, g);
  });
  const out = [...m.values()];
  out.forEach((g) => g.items.sort((a, b) => a.id.localeCompare(b.id)));
  return out.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}

export const toPublic = (products) => products.map((p) => ({
  id: p.id, name: p.name, category: p.category, description: p.description, image: p.image, price: p.sellingPrice, unit: p.unit,
  available: p.status === 'Available' && (!p.trackStock || p.stock > 0),
}));

/* ---------- profit ---------- */
function dayList(range, dates) {
  if (!range.start && !dates.length) return [];
  const sorted = [...dates].sort();
  const start = range.start || sorted[0];
  let end = range.end ? (range.end > todayISO() ? todayISO() : range.end) : sorted[sorted.length - 1];
  if (end < start) end = start;
  return eachDay(start, end).slice(-366);
}
const groupSum = (list, keyFn, init, add) => {
  const m = new Map();
  list.forEach((x) => { const k = keyFn(x); m.set(k, add(m.get(k) || { ...init }, x)); });
  return m;
};

export function computeProfit({ sales, purchases, expenses, range }) {
  const S = sales.filter((s) => inRange(s.date, range));
  const P = purchases.filter((p) => inRange(p.date, range));
  const E = expenses.filter((e) => inRange(e.date, range));
  const revenue = r2(sum(S, (s) => s.total)), cogs = r2(sum(S, (s) => s.cogs));
  const gross = r2(revenue - cogs), opex = r2(sum(E, (e) => e.price)), net = r2(gross - opex);
  const estimated = S.some((s) => s.costBasis === 'opening' || s.costBasis === 'none');

  const prodMap = groupSum(S, (s) => s.productId, { qty: 0, revenue: 0, cogs: 0 }, (a, s) => ({ name: s.productName, qty: a.qty + s.quantity, revenue: a.revenue + s.total, cogs: a.cogs + s.cogs }));
  const products = [...prodMap.entries()].map(([k, a]) => {
    const share = revenue > 0 ? (opex * a.revenue) / revenue : 0; // opex allocated by revenue share
    return { key: k, name: a.name, qty: a.qty, revenue: r2(a.revenue), cogs: r2(a.cogs), gross: r2(a.revenue - a.cogs), opexShare: r2(share), net: r2(a.revenue - a.cogs - share) };
  }).sort((a, b) => b.revenue - a.revenue);

  const empMap = groupSum(S, (s) => s.employee || 'Unassigned', { v: 0 }, (a, s) => ({ v: a.v + s.total }));
  const employees = [...empMap.entries()].map(([name, a]) => ({ key: name, name, value: r2(a.v) })).sort((a, b) => b.value - a.value);

  const days = dayList(range, [...S, ...P, ...E].map((x) => x.date));
  const dm = (list, f) => { const m = {}; list.forEach((x) => { m[x.date] = (m[x.date] || 0) + f(x); }); return m; };
  const dRev = dm(S, (s) => s.total), dCogs = dm(S, (s) => s.cogs), dQty = dm(S, (s) => s.quantity), dExp = dm(E, (e) => e.price), dPur = dm(P, (p) => p.total);
  const daily = days.map((d) => ({ key: d, name: fmtShort(d), revenue: r2(dRev[d] || 0), profit: r2((dRev[d] || 0) - (dCogs[d] || 0) - (dExp[d] || 0)),
    purchases: r2(dPur[d] || 0), qty: dQty[d] || 0 }));
  return { revenue, cogs, gross, opex, net, estimated, units: sum(S, (s) => s.quantity), purchaseCost: r2(sum(P, (p) => p.total)), products, employees, daily, S };
}

export function monthlySeries(sales, expenses) {
  const m = {};
  sales.forEach((s) => { const k = monthKey(s.date); m[k] = m[k] || { rev: 0, cogs: 0, exp: 0 }; m[k].rev += s.total; m[k].cogs += s.cogs; });
  expenses.forEach((e) => { const k = monthKey(e.date); m[k] = m[k] || { rev: 0, cogs: 0, exp: 0 }; m[k].exp += e.price; });
  return Object.keys(m).sort().map((k) => ({ key: k, name: fmtMonth(k), revenue: r2(m[k].rev), net: r2(m[k].rev - m[k].cogs - m[k].exp) }));
}

export function rowsToCSV(head, rows) {
  const cell = (v) => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  return [head, ...rows].map((r) => r.map(cell).join(',')).join('\r\n');
}
export function downloadCSV(text, filename) {
  const url = URL.createObjectURL(new Blob(['\ufeff' + text], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a'); a.href = url; a.download = filename; a.click(); URL.revokeObjectURL(url);
}