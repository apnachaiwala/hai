import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';

// Product-lines editor shared by Sales and Purchases (same pattern as the Add Expense form).
// A line is { key, productId, quantity, rate }. The unit always comes from the product itself, because stock is counted in that unit.
export const MAX_ITEMS = 50;
let seq = 0;
export const blankItem = (productId = '', rate = '') => ({ key: ++seq, productId, quantity: '', rate });
const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
export const itemBlank = (r) => !r.productId && r.quantity === '' && r.rate === '';
export const itemErrors = (r) => {
  const e = {};
  if (!r.productId) e.product = 'Choose a product.';
  const q = Number(r.quantity), p = Number(r.rate);
  if (r.quantity === '' || !(q > 0)) e.quantity = 'Must be above 0.';
  if (r.rate === '' || !(p >= 0)) e.rate = 'Must be 0 or more.';
  return e;
};
export const itemValid = (r) => !Object.keys(itemErrors(r)).length;
export const itemAmount = (r) => (itemValid(r) ? r2(Number(r.quantity) * Number(r.rate)) : 0);

const Err = ({ msg }) => (msg ? <p className="mt-1 text-xs text-red-700">{msg}</p> : null);
const cols = 'md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto]';

// mode: 'sale' (rate = selling price) or 'purchase' (rate = purchase price)
export default function BillItems({ products, rows, setRows, mode, errors = {} }) {
  const { money } = useApp();
  const [focusKey, setFocusKey] = useState(null);
  useEffect(() => { if (focusKey) document.getElementById(`bi-p-${focusKey}`)?.focus(); }, [focusKey]);
  const sale = mode === 'sale';

  const patch = (key, p) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...p } : r)));
  const pick = (key, id) => {
    const p = products.find((x) => x.id === id);
    patch(key, { productId: id, rate: p ? String(sale ? p.sellingPrice : p.purchasePrice) : '' });
  };
  const addRow = () => { const r = blankItem(); setRows((rs) => [...rs, r]); setFocusKey(r.key); };
  const removeRow = (key) => setRows((rs) => (rs.length > 1 ? rs.filter((r) => r.key !== key) : [blankItem()]));

  return (
    <div className="card space-y-3">
      <h2 className="font-display text-lg font-bold">Product Items</h2>
      <div className={`hidden gap-2 px-1 text-sm font-semibold md:grid ${cols}`} aria-hidden="true">
        <span>Product</span><span>Quantity</span><span>Unit</span><span>{sale ? 'Selling rate (₹)' : 'Purchase rate (₹)'}</span><span>Amount</span><span className="w-11" />
      </div>
      {rows.map((r, idx) => {
        const e = errors[r.key] || {};
        const p = products.find((x) => x.id === r.productId);
        const differs = sale && p && r.rate !== '' && Math.abs(Number(r.rate) - p.sellingPrice) > 0.001;
        return (
          <div key={r.key} className={`grid grid-cols-2 gap-2 rounded-xl border border-brown-200 bg-white p-3 md:items-start md:rounded-none md:border-0 md:bg-transparent md:p-0 ${cols}`}>
            <div className="col-span-2 md:col-span-1">
              <label className="label md:sr-only" htmlFor={`bi-p-${r.key}`}>Product {idx + 1}</label>
              <select id={`bi-p-${r.key}`} className="input" value={r.productId} onChange={(x) => pick(r.key, x.target.value)}>
                <option value="">Select product…</option>
                {products.map((x) => <option key={x.id} value={x.id}>{x.name}{x.status !== 'Available' ? ' (unavailable)' : ''}</option>)}
              </select>
              <Err msg={e.product} />
              {sale && p && p.trackStock && <p className="mt-1 text-xs text-brown-700">In stock: {p.stock} {p.unit}</p>}
              {!sale && p && <p className="mt-1 text-xs text-brown-700">Last purchase price: {money(p.purchasePrice)}</p>}
            </div>
            <div>
              <label className="label md:sr-only" htmlFor={`bi-q-${r.key}`}>Quantity</label>
              <input id={`bi-q-${r.key}`} type="number" inputMode="decimal" step="any" min="0" className="input" placeholder="0" value={r.quantity} onChange={(x) => patch(r.key, { quantity: x.target.value })} />
              <Err msg={e.quantity} />
            </div>
            <div>
              <p className="label md:sr-only">Unit</p>
              <p className="flex min-h-[44px] items-center text-sm">{p ? p.unit : '—'}</p>
            </div>
            <div>
              <label className="label md:sr-only" htmlFor={`bi-r-${r.key}`}>{sale ? 'Selling rate (₹)' : 'Purchase rate (₹)'}</label>
              <input id={`bi-r-${r.key}`} type="number" inputMode="decimal" step="any" min="0" className="input" placeholder="0" value={r.rate} onChange={(x) => patch(r.key, { rate: x.target.value })} />
              <Err msg={e.rate} />
              {differs && <p className="mt-1 text-xs text-tea-600">Menu price {money(p.sellingPrice)} – override will be recorded.</p>}
            </div>
            <div>
              <p className="label md:sr-only">Amount</p>
              <p className="flex min-h-[44px] items-center font-bold" aria-live="polite">{money(itemAmount(r))}</p>
            </div>
            <div className="col-span-2 md:col-span-1">
              <button type="button" className="btn-ghost w-full px-3 text-red-700 md:w-11" onClick={() => removeRow(r.key)} aria-label={`Remove product ${idx + 1}`}>
                <Trash2 size={18} /><span className="md:hidden">Remove</span>
              </button>
            </div>
          </div>
        );
      })}
      <button type="button" className="btn-ghost" onClick={addRow} disabled={rows.length >= MAX_ITEMS}><Plus size={18} /> Add Another Product</button>
    </div>
  );
}

// Live summary: item count, total quantity per unit and Grand Total.
export function BillSummary({ rows, products }) {
  const { money } = useApp();
  const valid = rows.filter(itemValid);
  const grand = r2(valid.reduce((t, r) => t + itemAmount(r), 0));
  const byUnit = {};
  valid.forEach((r) => { const u = products.find((p) => p.id === r.productId)?.unit || ''; byUnit[u] = r2((byUnit[u] || 0) + Number(r.quantity)); });
  const qtyText = Object.entries(byUnit).map(([u, q]) => `${q} ${u}`.trim()).join(' + ');
  return (
    <div className="card space-y-1 bg-brown-800 text-cream-100">
      <div className="flex flex-wrap justify-between gap-2 text-sm"><span>Total product items</span><strong>{valid.length}</strong></div>
      <div className="flex flex-wrap justify-between gap-2 text-sm"><span>Total quantity</span><strong>{qtyText || '—'}</strong></div>
      <div className="flex items-center justify-between gap-2 border-t border-brown-700 pt-2">
        <span className="text-lg font-semibold">Grand Total</span>
        <strong className="text-2xl text-tea-500 sm:text-3xl" aria-live="polite">{money(grand)}</strong>
      </div>
    </div>
  );
}