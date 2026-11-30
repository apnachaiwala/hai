import { Fragment, useEffect, useState } from 'react';
import { ExternalLink, ChevronLeft, ChevronRight, ChevronDown, ChevronUp } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { fmtDate } from '../utils/dateHelpers';
import { itemsOf } from '../utils/calculations';
import { Empty } from './Loading';

const PAGE = 10;
// Only real https links are clickable (blocks javascript: links from sheet data).
const Receipt = ({ url }) => (/^https:\/\//.test(url)
  ? <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-leaf-600 underline">View <ExternalLink size={14} /></a>
  : <span className="text-brown-700/60">—</span>);

const productText = (r) => {
  const names = itemsOf(r).map((i) => i.product);
  return names.length <= 2 ? names.join(', ') : `${names.slice(0, 2).join(', ')} +${names.length - 2} more`;
};
const qtyText = (r) => {
  const it = itemsOf(r);
  return it.length === 1 ? `${it[0].quantity} ${it[0].unit}`.trim() : `${it.length} items`;
};

export default function ExpenseTable({ rows }) {
  const { money } = useApp();
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState({});
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  useEffect(() => { if (page > pages) setPage(1); }, [pages, page]);
  useEffect(() => setPage(1), [rows.length]);
  if (!rows.length) return <Empty />;
  const view = rows.slice((page - 1) * PAGE, page * PAGE);
  const toggle = (id) => setOpen((o) => ({ ...o, [id]: !o[id] }));

  const Details = ({ r }) => (
    <div className="overflow-x-auto rounded-lg border border-brown-200 bg-cream-50">
      <table className="w-full text-sm">
        <thead><tr className="bg-cream-200"><th className="th">Product</th><th className="th">Qty</th><th className="th">Rate</th><th className="th text-right">Amount</th></tr></thead>
        <tbody>{itemsOf(r).map((i, n) => (
          <tr key={n} className="border-t border-brown-200/60"><td className="td">{i.product}</td><td className="td">{i.quantity} {i.unit}</td>
            <td className="td">{money(i.rate)}</td><td className="td text-right">{money(i.amount)}</td></tr>))}
          <tr className="border-t border-brown-200 font-bold"><td className="td" colSpan={3}>Bill total</td><td className="td text-right">{money(r.price)}</td></tr>
        </tbody>
      </table>
    </div>
  );
  const ToggleBtn = ({ r }) => (itemsOf(r).length > 1
    ? <button className="btn-ghost px-2 py-1 text-xs" onClick={() => toggle(r.id)} aria-expanded={!!open[r.id]}>{open[r.id] ? <ChevronUp size={14} /> : <ChevronDown size={14} />} Items</button>
    : null);

  return (
    <div>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full">
          <thead className="bg-brown-800 text-cream-100">
            <tr>{['Date', 'Employee', 'Product(s)', 'Liter/Kg', 'Total', 'Receipt', ''].map((h) => <th key={h} className="th">{h}</th>)}</tr>
          </thead>
          <tbody>
            {view.map((r) => (
              <Fragment key={r.id}>
                <tr className="border-b border-brown-200/60 odd:bg-white even:bg-cream-50">
                  <td className="td">{fmtDate(r.date)}</td><td className="td">{r.employee}</td><td className="td">{productText(r)}</td>
                  <td className="td">{qtyText(r)}</td><td className="td font-semibold">{money(r.price)}</td><td className="td"><Receipt url={r.receipt} /></td>
                  <td className="td"><ToggleBtn r={r} /></td>
                </tr>
                {open[r.id] && <tr className="bg-cream-50"><td className="td" colSpan={7}><Details r={r} /></td></tr>}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
      <div className="space-y-3 md:hidden">
        {view.map((r) => (
          <div key={r.id} className="rounded-xl border border-brown-200 bg-white p-3">
            <div className="flex justify-between gap-2"><p className="font-bold">{productText(r)}</p><p className="font-bold text-tea-600">{money(r.price)}</p></div>
            <p className="text-sm text-brown-700">{fmtDate(r.date)} · {r.employee} · {qtyText(r)}</p>
            <div className="mt-1 flex items-center justify-between gap-2 text-sm"><span>Receipt: <Receipt url={r.receipt} /></span><ToggleBtn r={r} /></div>
            {open[r.id] && <div className="mt-2"><Details r={r} /></div>}
          </div>
        ))}
      </div>
      <div className="mt-4 flex items-center justify-between">
        <button className="btn-ghost" disabled={page === 1} onClick={() => setPage(page - 1)}><ChevronLeft size={18} /> Prev</button>
        <span className="text-sm">Page {page} of {pages}</span>
        <button className="btn-ghost" disabled={page === pages} onClick={() => setPage(page + 1)}>Next <ChevronRight size={18} /></button>
      </div>
    </div>
  );
}