import { useState } from 'react';
import { Plus, Pencil, Trash2, Loader2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useShop } from '../context/ShopContext';
import { Field } from '../components/Field';
import FilePick from '../components/FilePick';
import { Loading, Empty, ErrorBox } from '../components/Loading';
import { isLow } from '../utils/shopLogic';

const UNITS = ['Piece', 'Cup', 'Liter', 'Kg', 'Packet'];
const CATS = ['Tea', 'Coffee', 'Snacks', 'Dairy', 'Drinks', 'General'];
const blank = { name: '', category: 'Tea', unit: 'Cup', purchasePrice: '', sellingPrice: '', stock: '', minStock: '', image: '', status: 'Available', description: '', trackStock: false };

function ProductForm({ initial, onClose }) {
  const { saveProduct } = useShop();
  const { notify } = useApp();
  const [f, setF] = useState(initial ? { ...initial } : blank);
  const [file, setFile] = useState(null);
  const [err, setErr] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const nonNeg = (v) => v !== '' && Number.isFinite(Number(v)) && Number(v) >= 0;

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const er = {};
    if (!f.name.trim()) er.name = 'Enter the product name.';
    if (!nonNeg(f.sellingPrice)) er.sellingPrice = 'Enter a selling price (0 or more).';
    if (!nonNeg(f.purchasePrice)) er.purchasePrice = 'Enter a purchase price (0 if none).';
    if (!nonNeg(f.stock)) er.stock = 'Enter stock (0 or more).';
    if (!nonNeg(f.minStock)) er.minStock = 'Enter minimum stock (0 or more).';
    if (f.image && !/^https:\/\//.test(f.image)) er.image = 'Image link must start with https://';
    setErr(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try {
      await saveProduct({ ...f, name: f.name.trim(), purchasePrice: Number(f.purchasePrice), sellingPrice: Number(f.sellingPrice), stock: Number(f.stock), minStock: Number(f.minStock) }, file);
      notify('success', 'Product saved.'); onClose();
    } catch (x) { notify('error', x.message); } finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 p-4">
      <form onSubmit={submit} noValidate className="card mx-auto grid max-w-2xl gap-3 sm:grid-cols-2">
        <h2 className="font-display text-xl font-bold sm:col-span-2">{initial ? 'Edit product' : 'Add product'}</h2>
        <Field label="Product name" id="pn" error={err.name} className="sm:col-span-2"><input id="pn" className="input" value={f.name} onChange={set('name')} maxLength={80} /></Field>
        <Field label="Category" id="pc"><input id="pc" list="cats" className="input" value={f.category} onChange={set('category')} /><datalist id="cats">{CATS.map((c) => <option key={c} value={c} />)}</datalist></Field>
        <Field label="Unit" id="pu"><select id="pu" className="input" value={f.unit} onChange={set('unit')}>{UNITS.map((u) => <option key={u}>{u}</option>)}</select></Field>
        <Field label="Selling price (₹) – shown to public" id="sp" error={err.sellingPrice}><input id="sp" type="number" step="any" min="0" inputMode="decimal" className="input" value={f.sellingPrice} onChange={set('sellingPrice')} /></Field>
        <Field label="Purchase price (₹) – private" id="pp" error={err.purchasePrice}><input id="pp" type="number" step="any" min="0" inputMode="decimal" className="input" value={f.purchasePrice} onChange={set('purchasePrice')} /></Field>
        <Field label="Available stock" id="st" error={err.stock}><input id="st" type="number" step="any" min="0" inputMode="decimal" className="input" value={f.stock} onChange={set('stock')} /></Field>
        <Field label="Minimum stock alert" id="ms" error={err.minStock}><input id="ms" type="number" step="any" min="0" inputMode="decimal" className="input" value={f.minStock} onChange={set('minStock')} /></Field>
        <label className="flex items-start gap-2 sm:col-span-2"><input type="checkbox" className="mt-1 h-5 w-5" checked={f.trackStock} onChange={set('trackStock')} />
          <span className="text-sm"><b>Track stock for this product.</b> Tick for items you buy and resell (biscuits, bottles). Leave unticked for items you make from ingredients (chai) – ingredients go in Expenses.</span></label>
        <Field label="Status" id="sts"><select id="sts" className="input" value={f.status} onChange={set('status')}><option>Available</option><option>Unavailable</option></select></Field>
        <Field label="Description (optional)" id="ds"><input id="ds" className="input" value={f.description} onChange={set('description')} maxLength={200} /></Field>
        <Field label="Image link (https://…)" id="im" error={err.image} className="sm:col-span-2"><input id="im" className="input" value={f.image.startsWith('data:') || f.image.startsWith('blob:') ? '' : f.image} onChange={set('image')} placeholder="Or upload a photo below" /></Field>
        <div className="sm:col-span-2"><p className="label">Upload product image (JPG/PNG, shown publicly)</p><FilePick id="pimg" file={file} onChange={setFile} imagesOnly label="Choose image" /></div>
        <div className="flex gap-2 sm:col-span-2">
          <button type="button" className="btn-ghost flex-1" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary flex-1" disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : 'Save product'}</button>
        </div>
      </form>
    </div>
  );
}

export default function AdminProducts() {
  const { money, notify } = useApp();
  const { products, deleteProduct, loading, error, loadAdmin } = useShop();
  const [edit, setEdit] = useState(null); // null | 'new' | product
  if (loading) return <Loading />;
  const del = async (p) => {
    if (!window.confirm(`Delete "${p.name}"? Past sales and purchases stay in the records. This cannot be undone.`)) return;
    try { await deleteProduct(p.id); notify('success', 'Product deleted.'); } catch (e) { notify('error', e.message); }
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-2xl font-bold sm:text-3xl">Products</h1>
        <button className="btn-primary" onClick={() => setEdit('new')}><Plus size={18} /> Add product</button>
      </div>
      {error && <ErrorBox message={error} onRetry={loadAdmin} />}
      <div className="card overflow-x-auto">
        {!products.length ? <Empty text="No products yet." hint="Add your first product." /> : (
          <table className="w-full">
            <thead className="bg-brown-800 text-cream-100"><tr>{['Product', 'Category', 'Purchase', 'Selling', 'Stock', 'Min', 'Status', ''].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
            <tbody>{products.map((p) => (
              <tr key={p.id} className="border-b border-brown-200/60 odd:bg-white">
                <td className="td font-semibold">{p.name}</td><td className="td">{p.category}</td><td className="td">{money(p.purchasePrice)}</td><td className="td">{money(p.sellingPrice)}</td>
                <td className={`td ${isLow(p) ? 'font-bold text-red-700' : ''}`}>{p.trackStock ? `${p.stock} ${p.unit}` : 'Not tracked'}</td><td className="td">{p.trackStock ? p.minStock : '—'}</td>
                <td className="td">{p.status}</td>
                <td className="td whitespace-nowrap"><button className="btn-ghost mr-1 px-2 py-1" onClick={() => setEdit(p)} aria-label={`Edit ${p.name}`}><Pencil size={16} /></button>
                  <button className="btn-ghost px-2 py-1 text-red-700" onClick={() => del(p)} aria-label={`Delete ${p.name}`}><Trash2 size={16} /></button></td>
              </tr>))}</tbody>
          </table>
        )}
      </div>
      {edit && <ProductForm initial={edit === 'new' ? null : edit} onClose={() => setEdit(null)} />}
    </div>
  );
}
