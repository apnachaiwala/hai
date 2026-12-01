import { useRef, useState } from 'react';
import { Loader2, Save } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useShop } from '../context/ShopContext';
import { Field } from '../components/Field';
import DateFilter from '../components/DateFilter';
import BillItems, { BillSummary, blankItem, itemBlank, itemErrors, itemValid, itemAmount } from '../components/BillItems';
import TxnHistory from '../components/TxnHistory';
import { Loading, ErrorBox } from '../components/Loading';
import { r2, groupLines } from '../utils/shopLogic';
import { todayISO, inRange } from '../utils/dateHelpers';

const newId = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random());

export default function Sales() {
  const { money, notify, settings, range } = useApp();
  const { products, sales, addSale, loading, error, loadAdmin } = useShop();
  const [f, setF] = useState({ date: todayISO(), payment: 'Cash', employee: '', approve: false });
  const [rows, setRows] = useState(() => [blankItem()]);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const cid = useRef(newId()); // same id is re-sent on retry, so the server ignores duplicates
  if (loading) return <Loading />;

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const valid = rows.filter(itemValid);
  const grand = r2(valid.reduce((t, r) => t + itemAmount(r), 0));

  // Stock check per product across ALL lines of the bill (the same product may appear on two lines).
  const need = {};
  valid.forEach((r) => { need[r.productId] = (need[r.productId] || 0) + Number(r.quantity); });
  const short = Object.entries(need).map(([id, q]) => {
    const p = products.find((x) => x.id === id);
    return p && p.trackStock && q > p.stock ? { name: p.name, stock: p.stock, unit: p.unit } : null;
  }).filter(Boolean);

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const active = rows.filter((r) => !itemBlank(r));
    const er = {};
    active.forEach((r) => { const x = itemErrors(r); if (Object.keys(x).length) er[r.key] = x; });
    setErrors(er);
    if (!active.length) return notify('error', 'Add at least one product.');
    if (Object.keys(er).length) return notify('error', 'Please fix the highlighted fields.');
    if (short.length && !f.approve) return notify('error', `Not enough stock for ${short.map((s) => s.name).join(', ')}. Tick the admin approval box to sell anyway.`);
    setBusy(true);
    try {
      await addSale({
        clientId: cid.current, date: f.date, payment: f.payment, employee: f.employee, allowNegativeStock: short.length > 0 && f.approve,
        items: active.map((r) => ({ productId: r.productId, quantity: Number(r.quantity), unitPrice: Number(r.rate) })),
      });
      notify('success', `Sale saved: ${active.length} item${active.length > 1 ? 's' : ''}, total ${money(grand)}.`);
      cid.current = newId(); setRows([blankItem()]); setErrors({}); setF({ ...f, approve: false });
    } catch (x) { notify('error', x.message); } finally { setBusy(false); }
  };

  const txns = groupLines(sales.filter((s) => inRange(s.date, range)));
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-bold sm:text-3xl">Sales</h1>
      {error && <ErrorBox message={error} onRetry={loadAdmin} />}
      <form onSubmit={submit} onKeyDown={(e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') e.preventDefault(); }} noValidate className="space-y-4">
        <div className="card grid gap-3 sm:grid-cols-3">
          <Field label="Sale date" id="sd2"><input id="sd2" type="date" className="input" value={f.date} onChange={set('date')} /></Field>
          <Field label="Payment method" id="pm"><select id="pm" className="input" value={f.payment} onChange={set('payment')}><option>Cash</option><option>UPI</option><option>Other</option></select></Field>
          <Field label="Employee (optional)" id="em"><select id="em" className="input" value={f.employee} onChange={set('employee')}><option value="">— none —</option>{settings.employees.map((n) => <option key={n}>{n}</option>)}</select></Field>
        </div>
        <BillItems products={products} rows={rows} setRows={setRows} mode="sale" errors={errors} />
        {short.length > 0 && (
          <label className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 p-3">
            <input type="checkbox" className="mt-1 h-5 w-5" checked={f.approve} onChange={(e) => setF({ ...f, approve: e.target.checked })} />
            <span className="text-sm text-red-800">Not enough stock: {short.map((s) => `${s.name} (only ${s.stock} ${s.unit})`).join(', ')}. <b>Admin approval:</b> allow this sale and let stock go below zero.</span>
          </label>
        )}
        <BillSummary rows={rows} products={products} />
        <button type="submit" disabled={busy} className="btn-primary w-full py-3 text-lg">{busy ? <><Loader2 className="animate-spin" /> Saving…</> : <><Save /> Save Sale</>}</button>
      </form>
      <DateFilter />
      <div className="card">
        <p className="mb-2 font-semibold">{txns.length} sales · {money(r2(txns.reduce((s, t) => s + t.total, 0)))}</p>
        <TxnHistory kind="sale" txns={txns} />
      </div>
    </div>
  );
}