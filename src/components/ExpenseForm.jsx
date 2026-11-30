import { useEffect, useRef, useState } from 'react';
import { Save, Loader2, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import FilePick from './FilePick';
import { todayISO } from '../utils/dateHelpers';

const UNITS = ['Piece', 'Litre', 'Kg', 'Gram', 'Packet', 'Box', 'Dozen'];
const MAX_ITEMS = 50;
// Suggested unit when a known product is chosen (you can always change it).
const DEFAULT_UNIT = { milk: 'Litre', water: 'Litre', 'tea powder': 'Kg', sugar: 'Kg', ginger: 'Kg', cardamom: 'Kg', 'paper cups': 'Packet', 'disposable glasses': 'Packet', biscuits: 'Packet' };

const newId = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random());
let seq = 0;
const blankRow = () => ({ key: ++seq, product: '', quantity: '', unit: 'Piece', rate: '', unitTouched: false });
const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const isBlank = (r) => !r.product.trim() && r.quantity === '' && r.rate === '';
const rowErrors = (r) => {
  const e = {};
  if (!r.product.trim()) e.product = 'Enter product name.';
  else if (r.product.trim().length > 100) e.product = 'Name is too long.';
  const q = Number(r.quantity), p = Number(r.rate);
  if (r.quantity === '' || !(q > 0)) e.quantity = 'Must be above 0.';
  if (r.rate === '' || !(p >= 0)) e.rate = 'Must be 0 or more.';
  return e;
};
const isValid = (r) => !Object.keys(rowErrors(r)).length;
const amountOf = (r) => (isValid(r) ? round2(Number(r.quantity) * Number(r.rate)) : 0);

export default function ExpenseForm({ onSaved }) {
  const { settings, addExpense, notify, money } = useApp();
  const [date, setDate] = useState(todayISO());
  const [employee, setEmployee] = useState(settings.employees[0] || '');
  const [rows, setRows] = useState(() => [blankRow()]);
  const [file, setFile] = useState(null);
  const [formKey, setFormKey] = useState(0);
  const [errors, setErrors] = useState({ rows: {} });
  const [saving, setSaving] = useState(false);
  const [focusKey, setFocusKey] = useState(null);
  const clientId = useRef(newId()); // same id is re-sent on retry, so the server ignores duplicates

  useEffect(() => { if (focusKey) document.getElementById(`p-${focusKey}`)?.focus(); }, [focusKey]);

  const patch = (key, p) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...p } : r)));
  const setProduct = (key, value) => {
    const unit = DEFAULT_UNIT[value.trim().toLowerCase()];
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, product: value, ...(unit && !r.unitTouched ? { unit } : {}) } : r)));
  };
  const addRow = () => { const r = blankRow(); setRows((rs) => [...rs, r]); setFocusKey(r.key); };
  const removeRow = (key) => setRows((rs) => (rs.length > 1 ? rs.filter((r) => r.key !== key) : [blankRow()]));

  // ----- live bill summary -----
  const valid = rows.filter(isValid);
  const grand = round2(valid.reduce((t, r) => t + amountOf(r), 0));
  const qtyByUnit = {};
  valid.forEach((r) => { qtyByUnit[r.unit] = round2((qtyByUnit[r.unit] || 0) + Number(r.quantity)); });
  const qtyText = Object.entries(qtyByUnit).map(([u, q]) => `${q} ${u}`).join(' + ');

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;
    const active = rows.filter((r) => !isBlank(r));
    const er = { rows: {} };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) er.date = 'Choose a date.';
    if (!employee) er.employee = 'Choose who bought it.';
    if (!active.length) er.items = 'Add at least one product.';
    active.forEach((r) => { const x = rowErrors(r); if (Object.keys(x).length) er.rows[r.key] = x; });
    setErrors(er);
    if (er.date || er.employee || er.items || Object.keys(er.rows).length) {
      return notify('error', er.items || 'Please fix the highlighted fields.');
    }
    setSaving(true);
    try {
      await addExpense({
        clientId: clientId.current, date, employee,
        items: active.map((r) => ({ product: r.product.trim(), quantity: Number(r.quantity), unit: r.unit, rate: Number(r.rate) })),
      }, file);
      notify('success', `Bill saved: ${active.length} item${active.length > 1 ? 's' : ''}, total ${money(grand)}.`);
      setDate(todayISO()); setEmployee(settings.employees[0] || ''); setRows([blankRow()]); setFile(null);
      setErrors({ rows: {} }); setFormKey((k) => k + 1); clientId.current = newId();
      onSaved && onSaved();
    } catch (err) {
      notify('error', err.message || 'Could not save. Please try again.');
    } finally { setSaving(false); }
  };

  const Err = ({ msg }) => (msg ? <p className="mt-1 text-xs text-red-700">{msg}</p> : null);
  // Enter inside a field must not submit the bill by accident.
  const onKeyDown = (e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') e.preventDefault(); };
  const cols = 'md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto]';

  return (
    <form onSubmit={submit} onKeyDown={onKeyDown} className="space-y-4" noValidate>
      <div className="card grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="date">Date</label>
          <input id="date" type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} /><Err msg={errors.date} /></div>
        <div><label className="label" htmlFor="emp">Employee Name</label>
          <select id="emp" className="input" value={employee} onChange={(e) => setEmployee(e.target.value)}>
            {settings.employees.map((n) => <option key={n}>{n}</option>)}
          </select><Err msg={errors.employee} /></div>
        <div className="sm:col-span-2">
          <p className="label">Receipt / bill photo (optional – JPG, PNG or PDF, up to 5 MB)</p>
          <FilePick key={formKey} id="rc" file={file} onChange={setFile} label="Choose photo or PDF" />
        </div>
      </div>

      <div className="card space-y-3">
        <h2 className="font-display text-lg font-bold">Product Items</h2>
        <datalist id="expense-products">{settings.products.map((p) => <option key={p} value={p} />)}</datalist>

        <div className={`hidden gap-2 px-1 text-sm font-semibold md:grid ${cols}`} aria-hidden="true">
          <span>Product</span><span>Quantity</span><span>Unit</span><span>Rate (₹)</span><span>Amount</span><span className="w-11" />
        </div>

        {rows.map((r, idx) => {
          const e = errors.rows[r.key] || {};
          return (
            <div key={r.key} className={`grid grid-cols-2 gap-2 rounded-xl border border-brown-200 bg-white p-3 md:items-start md:rounded-none md:border-0 md:bg-transparent md:p-0 ${cols}`}>
              <div className="col-span-2 md:col-span-1">
                <label className="label md:sr-only" htmlFor={`p-${r.key}`}>Product {idx + 1}</label>
                <input id={`p-${r.key}`} list="expense-products" className="input" placeholder="e.g. Milk" maxLength={100} value={r.product} onChange={(x) => setProduct(r.key, x.target.value)} />
                <Err msg={e.product} />
              </div>
              <div>
                <label className="label md:sr-only" htmlFor={`q-${r.key}`}>Quantity</label>
                <input id={`q-${r.key}`} type="number" inputMode="decimal" step="any" min="0" className="input" placeholder="0" value={r.quantity} onChange={(x) => patch(r.key, { quantity: x.target.value })} />
                <Err msg={e.quantity} />
              </div>
              <div>
                <label className="label md:sr-only" htmlFor={`u-${r.key}`}>Unit</label>
                <select id={`u-${r.key}`} className="input" value={r.unit} onChange={(x) => patch(r.key, { unit: x.target.value, unitTouched: true })}>
                  {UNITS.map((u) => <option key={u}>{u}</option>)}
                </select>
              </div>
              <div>
                <label className="label md:sr-only" htmlFor={`r-${r.key}`}>Rate (₹ per unit)</label>
                <input id={`r-${r.key}`} type="number" inputMode="decimal" step="any" min="0" className="input" placeholder="0" value={r.rate} onChange={(x) => patch(r.key, { rate: x.target.value })} />
                <Err msg={e.rate} />
              </div>
              <div>
                <p className="label md:sr-only">Amount</p>
                <p className="flex min-h-[44px] items-center font-bold" aria-live="polite">{money(amountOf(r))}</p>
              </div>
              <div className="col-span-2 md:col-span-1">
                <button type="button" className="btn-ghost w-full px-3 text-red-700 md:w-11" onClick={() => removeRow(r.key)} aria-label={`Remove product ${idx + 1}`}>
                  <Trash2 size={18} /><span className="md:hidden">Remove</span>
                </button>
              </div>
            </div>
          );
        })}

        {errors.items && <p className="text-sm font-semibold text-red-700">{errors.items}</p>}
        <button type="button" className="btn-ghost" onClick={addRow} disabled={rows.length >= MAX_ITEMS}><Plus size={18} /> Add Another Product</button>
      </div>

      <div className="card space-y-1 bg-brown-800 text-cream-100">
        <div className="flex flex-wrap justify-between gap-2 text-sm"><span>Total product items</span><strong>{valid.length}</strong></div>
        <div className="flex flex-wrap justify-between gap-2 text-sm"><span>Total quantity</span><strong>{qtyText || '—'}</strong></div>
        <div className="flex items-center justify-between gap-2 border-t border-brown-700 pt-2">
          <span className="text-lg font-semibold">Grand Total</span>
          <strong className="text-2xl text-tea-500 sm:text-3xl" aria-live="polite">{money(grand)}</strong>
        </div>
      </div>

      <button type="submit" disabled={saving} className="btn-primary w-full py-3 text-lg">
        {saving ? <><Loader2 className="animate-spin" /> Saving…</> : <><Save /> Save Expense</>}
      </button>
    </form>
  );
}