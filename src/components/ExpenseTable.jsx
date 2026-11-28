import { useEffect, useState } from 'react';
import { ExternalLink, ChevronLeft, ChevronRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { fmtDate } from '../utils/dateHelpers';
import { Empty } from './Loading';

const PAGE = 10;
// Only real https links are clickable (blocks javascript: links from sheet data).
const Receipt = ({ url }) => (/^https:\/\//.test(url)
  ? <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-leaf-600 underline">View <ExternalLink size={14} /></a>
  : <span className="text-brown-700/60">—</span>);

export default function ExpenseTable({ rows }) {
  const { money } = useApp();
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  useEffect(() => { if (page > pages) setPage(1); }, [pages, page]);
  useEffect(() => setPage(1), [rows.length]);
  if (!rows.length) return <Empty />;
  const view = rows.slice((page - 1) * PAGE, page * PAGE);

  return (
    <div>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full">
          <thead className="bg-brown-800 text-cream-100">
            <tr>{['Date', 'Employee', 'Product', 'Liter/Kg', 'Price', 'Receipt'].map((h) => <th key={h} className="th">{h}</th>)}</tr>
          </thead>
          <tbody>
            {view.map((r) => (
              <tr key={r.id} className="border-b border-brown-200/60 odd:bg-white even:bg-cream-50">
                <td className="td">{fmtDate(r.date)}</td><td className="td">{r.employee}</td><td className="td">{r.product}</td>
                <td className="td">{r.quantity}</td><td className="td font-semibold">{money(r.price)}</td><td className="td"><Receipt url={r.receipt} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="space-y-3 md:hidden">
        {view.map((r) => (
          <div key={r.id} className="rounded-xl border border-brown-200 bg-white p-3">
            <div className="flex justify-between"><p className="font-bold">{r.product}</p><p className="font-bold text-tea-600">{money(r.price)}</p></div>
            <p className="text-sm text-brown-700">{fmtDate(r.date)} · {r.employee} · {r.quantity} L/Kg</p>
            <div className="mt-1 text-sm">Receipt: <Receipt url={r.receipt} /></div>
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
