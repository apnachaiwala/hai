import { useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Loader2, Save } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useShop } from '../context/ShopContext';
import { Field } from '../components/Field';
import FilePick from '../components/FilePick';
import DateFilter from '../components/DateFilter';
import { Loading, Empty, ErrorBox } from '../components/Loading';
import { r2 } from '../utils/shopLogic';
import { todayISO, inRange, fmtDate } from '../utils/dateHelpers';

const newId = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random());
const Receipt = ({ url }) => (/^https:\/\//.test(url) ? <a href={url} target="_blank" rel="noopener noreferrer" className="font-semibold text-leaf-600 underline">View</a> : <span>—</span>);

export default function Purchases() {
  const { money, notify, range } = useApp();
  const { products, purchases, addPurchase, loading, error, loadAdmin } = useShop();
  const [params] = useSearchParams();
  const pre = products.find((p) => p.id === params.get('product'));
  const [f, setF] = useState({ date: todayISO(), productId: pre?.id || '', quantity: '', unitPrice: pre ? String(pre.purchasePrice) : '', supplier: '' });
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const cid = useRef(newId());
  if (loading) return <Loading />;

  const qty = Number(f.quantity), price = Number(f.unitPrice);
  const total = r2((qty > 0 ? qty : 0) * (price > 0 ? price : 0));
  const prod = products.find((p) => p.id === f.productId);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const pick = (e) => { const p = products.find((x) => x.id === e.target.value); setF({ ...f, productId: e.target.value, unitPrice: p ? String(p.purchasePrice) : '' }); };

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!prod) return notify('error', 'Choose a product.');
    if (!(qty > 0)) return notify('error', 'Quantity must be above 0.');
    if (f.unitPrice === '' || !(price >= 0)) return notify('error', 'Enter the purchase price per unit.');
    setBusy(true);
    try {
      await addPurchase({ clientId: cid.current, date: f.date, productId: prod.id, quantity: qty, unitPrice: price, supplier: f.supplier.trim() }, file);
      notify('success', 'Purchase saved and stock updated.');
      cid.current = newId(); setF({ ...f, productId: '', quantity: '', unitPrice: '', supplier: '' }); setFile(null);
    } catch (x) { notify('error', x.message); } finally { setBusy(false); }
  };

  const rows = purchases.filter((p) => inRange(p.date, range)).sort((a, b) => b.date.localeCompare(a.date));
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-bold sm:text-3xl">Purchases / Stock Entry</h1>
      {error && <ErrorBox message={error} onRetry={loadAdmin} />}
      <p className="rounded-xl border border-tea-500 bg-tea-500/10 p-3 text-sm">Record only items you <b>buy to resell</b> here. Do <b>not</b> enter the same bill again under Expenses, or the cost will be counted twice.</p>
      <form onSubmit={submit} noValidate className="card grid gap-3 sm:grid-cols-2">
        <Field label="Purchase date" id="pd"><input id="pd" type="date" className="input" value={f.date} onChange={set('date')} /></Field>
        <Field label="Product" id="pp3"><select id="pp3" className="input" value={f.productId} onChange={pick}><option value="">Select product…</option>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
        <Field label={`Quantity purchased${prod ? ` (${prod.unit})` : ''}`} id="pq"><input id="pq" type="number" step="any" min="0" inputMode="decimal" className="input" value={f.quantity} onChange={set('quantity')} /></Field>
        <Field label="Purchase price per unit (₹)" id="pu3"><input id="pu3" type="number" step="any" min="0" inputMode="decimal" className="input" value={f.unitPrice} onChange={set('unitPrice')} /></Field>
        <Field label="Total purchase cost" id="pt"><input id="pt" className="input bg-cream-200 font-bold" readOnly value={money(total)} /></Field>
        <Field label="Supplier (optional)" id="sup"><input id="sup" className="input" maxLength={80} value={f.supplier} onChange={set('supplier')} /></Field>
        <div className="sm:col-span-2"><p className="label">Receipt (optional)</p><FilePick id="prc" file={file} onChange={setFile} label="Choose photo or PDF" /></div>
        <button type="submit" disabled={busy} className="btn-green py-3 text-lg sm:col-span-2">{busy ? <><Loader2 className="animate-spin" /> Saving…</> : <><Save /> Save Purchase</>}</button>
      </form>
      <DateFilter />
      <div className="card overflow-x-auto">
        <p className="mb-2 font-semibold">{rows.length} purchases · {money(rows.reduce((s, r) => s + r.total, 0))}</p>
        {!rows.length ? <Empty text="No purchases in this period." /> : (
          <table className="w-full"><thead className="bg-brown-800 text-cream-100"><tr>{['Date', 'Product', 'Qty', 'Price/unit', 'Total', 'Supplier', 'Receipt'].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
            <tbody>{rows.slice(0, 50).map((p) => (
              <tr key={p.id} className="border-b border-brown-200/60 odd:bg-white"><td className="td">{fmtDate(p.date)}</td><td className="td">{p.productName}</td><td className="td">{p.quantity}</td>
                <td className="td">{money(p.unitPrice)}</td><td className="td font-semibold">{money(p.total)}</td><td className="td">{p.supplier || '—'}</td><td className="td"><Receipt url={p.receipt} /></td></tr>))}</tbody></table>
        )}
      </div>
    </div>
  );
}
