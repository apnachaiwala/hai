import { useEffect, useMemo, useRef, useState } from 'react';
import { Save, Loader2, Upload, FileText } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MAX_FILE_MB, ALLOWED_TYPES } from '../config';
import { todayISO } from '../utils/dateHelpers';

const newId = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random());
const blank = (emp) => ({ date: todayISO(), employee: emp || '', product: '', quantity: '', price: '' });

export default function ExpenseForm({ onSaved }) {
  const { settings, addExpense, notify } = useApp();
  const [f, setF] = useState(() => blank(settings.employees[0]));
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const clientId = useRef(newId()); // same id is re-sent on retry, so the backend can ignore duplicates
  const fileInput = useRef(null);
  const preview = useMemo(() => (file && file.type.startsWith('image/') ? URL.createObjectURL(file) : ''), [file]);
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const pickFile = (e) => {
    const x = e.target.files[0];
    if (!x) return setFile(null);
    if (!ALLOWED_TYPES.includes(x.type)) { notify('error', 'Receipt must be a JPG, PNG or PDF file.'); e.target.value = ''; return; }
    if (x.size > MAX_FILE_MB * 1024 * 1024) { notify('error', `Receipt is too big. Maximum size is ${MAX_FILE_MB} MB.`); e.target.value = ''; return; }
    setFile(x);
  };

  const validate = () => {
    const er = {};
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date)) er.date = 'Choose a date.';
    if (!f.employee) er.employee = 'Choose who bought it.';
    if (!f.product.trim()) er.product = 'Enter the product name.';
    if (f.product.length > 100) er.product = 'Product name is too long.';
    if (f.quantity === '' || !(Number(f.quantity) > 0)) er.quantity = 'Enter a quantity greater than 0.';
    if (f.price === '' || !(Number(f.price) >= 0)) er.price = 'Enter a price of 0 or more.';
    setErrors(er);
    return !Object.keys(er).length;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (saving || !validate()) return;
    setSaving(true);
    try {
      await addExpense({ clientId: clientId.current, date: f.date, employee: f.employee, product: f.product.trim(), quantity: Number(f.quantity), price: Number(f.price) }, file);
      notify('success', 'Expense saved.');
      setF(blank(settings.employees[0])); setFile(null); setErrors({}); clientId.current = newId();
      if (fileInput.current) fileInput.current.value = '';
      onSaved && onSaved();
    } catch (err) {
      notify('error', err.message || 'Could not save. Please try again.');
    } finally { setSaving(false); }
  };

  const Err = ({ k }) => (errors[k] ? <p className="mt-1 text-sm text-red-700">{errors[k]}</p> : null);

  return (
    <form onSubmit={submit} className="card grid gap-4 sm:grid-cols-2" noValidate>
      <div><label className="label" htmlFor="date">Date</label>
        <input id="date" type="date" className="input" value={f.date} onChange={set('date')} /><Err k="date" /></div>
      <div><label className="label" htmlFor="emp">Employee Name</label>
        <select id="emp" className="input" value={f.employee} onChange={set('employee')}>
          {settings.employees.map((n) => <option key={n}>{n}</option>)}
        </select><Err k="employee" /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor="prod">Product Name</label>
        <input id="prod" list="products" className="input" placeholder="e.g. Milk" value={f.product} onChange={set('product')} maxLength={100} />
        <datalist id="products">{settings.products.map((p) => <option key={p} value={p} />)}</datalist><Err k="product" /></div>
      <div><label className="label" htmlFor="qty">Liter / Kg</label>
        <input id="qty" type="number" inputMode="decimal" step="any" min="0" className="input" placeholder="e.g. 5.5" value={f.quantity} onChange={set('quantity')} /><Err k="quantity" /></div>
      <div><label className="label" htmlFor="price">Price (₹)</label>
        <input id="price" type="number" inputMode="decimal" step="any" min="0" className="input" placeholder="e.g. 250" value={f.price} onChange={set('price')} /><Err k="price" /></div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="rc">Receipt (optional – JPG, PNG or PDF, up to {MAX_FILE_MB} MB)</label>
        <label htmlFor="rc" className="btn-ghost cursor-pointer w-full sm:w-auto"><Upload size={18} /> {file ? 'Change file' : 'Choose photo or PDF'}</label>
        <input id="rc" ref={fileInput} type="file" accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf" className="sr-only" onChange={pickFile} />
        {file && (
          <div className="mt-3 flex items-center gap-3 rounded-xl border border-brown-200 bg-white p-2">
            {preview ? <img src={preview} alt="Receipt preview" className="h-20 w-20 rounded-lg object-cover" /> : <FileText size={40} className="text-tea-500" />}
            <p className="break-all text-sm">{file.name}</p>
          </div>
        )}
      </div>
      <button type="submit" disabled={saving} className="btn-primary sm:col-span-2 py-3 text-lg">
        {saving ? <><Loader2 className="animate-spin" /> Saving…</> : <><Save /> Save Expense</>}
      </button>
    </form>
  );
}
