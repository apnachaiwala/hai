import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Loader2, Save } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useShop } from '../context/ShopContext';
import { Field } from '../components/Field';
import FilePick from '../components/FilePick';
import DateFilter from '../components/DateFilter';
import BillItems, { BillSummary, blankItem, itemBlank, itemErrors, itemValid, itemAmount } from '../components/BillItems';
import TxnHistory from '../components/TxnHistory';
import { Loading, ErrorBox } from '../components/Loading';
import { r2, groupLines } from '../utils/shopLogic';
import { todayISO, inRange } from '../utils/dateHelpers';

const newId = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random());

export default function Purchases() {
  const { money, notify, range } = useApp();
  const { products, purchases, addPurchase, loading, error, loadAdmin } = useShop();
  const [params] = useSearchParams();
  const pre = products.find((p) => p.id === params.get('product'));
  const [f, setF] = useState({ date: todayISO(), supplier: '' });
  const [rows, setRows] = useState(() => [blankItem()]);
  const [errors, setErrors] = useState({});
  const [file, setFile] = useState(null);
  const [formKey, setFormKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const cid = useRef(newId());

  // "Record purchase" from a low-stock alert: pre-fill the first line once the products are loaded.
  useEffect(() => {
    if (pre && rows.length === 1 && itemBlank(rows[0])) setRows([blankItem(pre.id, String(pre.purchasePrice))]);
  }, [pre?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) return <Loading />;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const grand = r2(rows.filter(itemValid).reduce((t, r) => t + itemAmount(r), 0));

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const active = rows.filter((r) => !itemBlank(r));
    const er = {};
    active.forEach((r) => { const x = itemErrors(r); if (Object.keys(x).length) er[r.key] = x; });
    setErrors(er);
    if (!active.length) return notify('error', 'Add at least one product.');
    if (Object.keys(er).length) return notify('error', 'Please fix the highlighted fields.');
    setBusy(true);
    try {
      await addPurchase({
        clientId: cid.current, date: f.date, supplier: f.supplier.trim(),
        items: active.map((r) => ({ productId: r.productId, quantity: Number(r.quantity), unitPrice: Number(r.rate) })),
      }, file);
      notify('success', `Purchase saved and stock updated: ${active.length} item${active.length > 1 ? 's' : ''}, total ${money(grand)}.`);
      cid.current = newId(); setRows([blankItem()]); setErrors({}); setF({ ...f, supplier: '' }); setFile(null); setFormKey((k) => k + 1);
    } catch (x) { notify('error', x.message); } finally { setBusy(false); }
  };

  const txns = groupLines(purchases.filter((p) => inRange(p.date, range)));
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-bold sm:text-3xl">Purchases / Stock Entry</h1>
      {error && <ErrorBox message={error} onRetry={loadAdmin} />}
      <p className="rounded-xl border border-tea-500 bg-tea-500/10 p-3 text-sm">Record only items you <b>buy to resell</b> here. Do <b>not</b> enter the same bill again under Expenses, or the cost will be counted twice.</p>
      <form onSubmit={submit} onKeyDown={(e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') e.preventDefault(); }} noValidate className="space-y-4">
        <div className="card grid gap-3 sm:grid-cols-2">
          <Field label="Purchase date" id="pd"><input id="pd" type="date" className="input" value={f.date} onChange={set('date')} /></Field>
          <Field label="Supplier (optional)" id="sup"><input id="sup" className="input" maxLength={80} value={f.supplier} onChange={set('supplier')} /></Field>
          <div className="sm:col-span-2"><p className="label">Receipt (optional)</p><FilePick key={formKey} id="prc" file={file} onChange={setFile} label="Choose photo or PDF" /></div>
        </div>
        <BillItems products={products} rows={rows} setRows={setRows} mode="purchase" errors={errors} />
        <BillSummary rows={rows} products={products} />
        <button type="submit" disabled={busy} className="btn-green w-full py-3 text-lg">{busy ? <><Loader2 className="animate-spin" /> Saving…</> : <><Save /> Save Purchase</>}</button>
      </form>
      <DateFilter />
      <div className="card">
        <p className="mb-2 font-semibold">{txns.length} purchases · {money(r2(txns.reduce((s, t) => s + t.total, 0)))}</p>
        <TxnHistory kind="purchase" txns={txns} />
      </div>
    </div>
  );
}