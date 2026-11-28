import { useRef, useState } from 'react';
import { Loader2, Save } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useShop } from '../context/ShopContext';
import { Field } from '../components/Field';
import DateFilter from '../components/DateFilter';
import { Loading, Empty, ErrorBox } from '../components/Loading';
import { r2 } from '../utils/shopLogic';
import { todayISO, inRange, fmtDate } from '../utils/dateHelpers';

const newId = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random());

export default function Sales() {
  const { money, notify, settings, range } = useApp();
  const { products, sales, addSale, loading, error, loadAdmin } = useShop();
  const [f, setF] = useState({ date: todayISO(), productId: '', quantity: '1', unitPrice: '', payment: 'Cash', employee: '', approve: false });
  const [busy, setBusy] = useState(false);
  const cid = useRef(newId());
  if (loading) return <Loading />;

  const prod = products.find((p) => p.id === f.productId);
  const qty = Number(f.quantity), price = f.unitPrice === '' ? 0 : Number(f.unitPrice);
  const total = r2((qty > 0 ? qty : 0) * price);
  const override = prod && f.unitPrice !== '' && Math.abs(price - prod.sellingPrice) > 0.001;
  const short = prod && prod.trackStock && qty > prod.stock;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const pick = (e) => { const p = products.find((x) => x.id === e.target.value); setF({ ...f, productId: e.target.value, unitPrice: p ? String(p.sellingPrice) : '', approve: false }); };

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!prod) return notify('error', 'Choose a product.');
    if (!(qty > 0)) return notify('error', 'Quantity must be above 0.');
    if (!(price >= 0) || f.unitPrice === '') return notify('error', 'Enter a valid unit price.');
    if (short && !f.approve) return notify('error', `Only ${prod.stock} ${prod.unit} in stock. Tick the admin approval box to sell more.`);
    setBusy(true);
    try {
      await addSale({ clientId: cid.current, date: f.date, productId: prod.id, quantity: qty, ...(override ? { unitPrice: price } : {}), payment: f.payment, employee: f.employee, allowNegativeStock: !!(short && f.approve) });
      notify('success', 'Sale saved.');
      cid.current = newId(); setF({ ...f, productId: '', quantity: '1', unitPrice: '', approve: false });
    } catch (x) { notify('error', x.message); } finally { setBusy(false); }
  };

  const rows = sales.filter((s) => inRange(s.date, range)).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-bold sm:text-3xl">Sales</h1>
      {error && <ErrorBox message={error} onRetry={loadAdmin} />}
      <form onSubmit={submit} noValidate className="card grid gap-3 sm:grid-cols-2">
        <Field label="Sale date" id="sd2"><input id="sd2" type="date" className="input" value={f.date} onChange={set('date')} /></Field>
        <Field label="Product" id="sp2"><select id="sp2" className="input" value={f.productId} onChange={pick}><option value="">Select product…</option>
          {products.map((p) => <option key={p.id} value={p.id}>{p.name}{p.status !== 'Available' ? ' (unavailable)' : ''}</option>)}</select></Field>
        <Field label={`Quantity sold${prod ? ` (${prod.unit})` : ''}`} id="q2"><input id="q2" type="number" step="any" min="0" inputMode="decimal" className="input" value={f.quantity} onChange={set('quantity')} /></Field>
        <Field label="Unit selling price (₹)" id="up2"><input id="up2" type="number" step="any" min="0" inputMode="decimal" className="input" value={f.unitPrice} onChange={set('unitPrice')} />
          {override && <p className="mt-1 text-sm text-tea-600">Price differs from the menu price ({money(prod.sellingPrice)}). The override will be recorded.</p>}</Field>
        <Field label="Total sale amount" id="t2"><input id="t2" className="input bg-cream-200 font-bold" readOnly value={money(total)} /></Field>
        <Field label="Payment method" id="pm"><select id="pm" className="input" value={f.payment} onChange={set('payment')}><option>Cash</option><option>UPI</option><option>Other</option></select></Field>
        <Field label="Employee (optional)" id="em"><select id="em" className="input" value={f.employee} onChange={set('employee')}><option value="">— none —</option>{settings.employees.map((n) => <option key={n}>{n}</option>)}</select></Field>
        {short && (
          <label className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 p-3 sm:col-span-2">
            <input type="checkbox" className="mt-1 h-5 w-5" checked={f.approve} onChange={(e) => setF({ ...f, approve: e.target.checked })} />
            <span className="text-sm text-red-800">Only {prod.stock} {prod.unit} in stock. <b>Admin approval:</b> allow this sale and let stock go below zero.</span>
          </label>
        )}
        <button type="submit" disabled={busy} className="btn-primary py-3 text-lg sm:col-span-2">{busy ? <><Loader2 className="animate-spin" /> Saving…</> : <><Save /> Save Sale</>}</button>
      </form>
      <DateFilter />
      <div className="card overflow-x-auto">
        <p className="mb-2 font-semibold">{rows.length} sales · {money(rows.reduce((s, r) => s + r.total, 0))}</p>
        {!rows.length ? <Empty text="No sales in this period." /> : (
          <table className="w-full"><thead className="bg-brown-800 text-cream-100"><tr>{['Date', 'Product', 'Qty', 'Price', 'Total', 'Payment', 'Employee', 'Notes'].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
            <tbody>{rows.slice(0, 50).map((s) => (
              <tr key={s.id} className="border-b border-brown-200/60 odd:bg-white"><td className="td">{fmtDate(s.date)}</td><td className="td">{s.productName}</td><td className="td">{s.quantity}</td><td className="td">{money(s.unitPrice)}</td>
                <td className="td font-semibold">{money(s.total)}</td><td className="td">{s.payment}</td><td className="td">{s.employee || '—'}</td>
                <td className="td text-xs">{[s.priceOverride && 'price override', s.stockOverride && 'stock override'].filter(Boolean).join(', ')}</td></tr>))}</tbody></table>
        )}
        {rows.length > 50 && <p className="mt-2 text-xs text-brown-700">Showing the latest 50 of {rows.length}.</p>}
      </div>
    </div>
  );
}
