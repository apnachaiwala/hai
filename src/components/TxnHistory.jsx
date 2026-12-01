import { Fragment, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { fmtDate } from '../utils/dateHelpers';
import { Empty } from './Loading';

// Transaction history for Sales and Purchases. txns come from groupLines(): one row per bill, total = sum of its lines.
const Receipt = ({ url }) => (/^https:\/\//.test(url)
  ? <a href={url} target="_blank" rel="noopener noreferrer" className="font-semibold text-leaf-600 underline">View</a>
  : <span>—</span>);

const names = (t) => {
  const n = [...new Set(t.items.map((i) => i.productName))];
  return n.length <= 2 ? n.join(', ') : `${n.slice(0, 2).join(', ')} +${n.length - 2} more`;
};

export default function TxnHistory({ kind, txns, limit = 50 }) {
  const { money } = useApp();
  const [open, setOpen] = useState({});
  const sale = kind === 'sale';
  if (!txns.length) return <Empty text={sale ? 'No sales in this period.' : 'No purchases in this period.'} />;
  const head = sale ? ['ID', 'Date', 'Product(s)', 'Items', 'Total', 'Payment', 'Employee', 'Notes', ''] : ['ID', 'Date', 'Product(s)', 'Items', 'Total', 'Supplier', 'Receipt', ''];
  const note = (t) => [t.items.some((i) => i.priceOverride) && 'price override', t.items.some((i) => i.stockOverride) && 'stock override'].filter(Boolean).join(', ');

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead className="bg-brown-800 text-cream-100"><tr>{head.map((h, i) => <th key={i} className="th">{h}</th>)}</tr></thead>
        <tbody>
          {txns.slice(0, limit).map((t) => (
            <Fragment key={t.id}>
              <tr className="border-b border-brown-200/60 odd:bg-white">
                <td className="td whitespace-nowrap">{t.id}</td><td className="td whitespace-nowrap">{fmtDate(t.date)}</td><td className="td">{names(t)}</td>
                <td className="td">{t.items.length}</td><td className="td font-semibold">{money(t.total)}</td>
                {sale
                  ? <><td className="td">{t.payment}</td><td className="td">{t.employee || '—'}</td><td className="td text-xs">{note(t)}</td></>
                  : <><td className="td">{t.supplier || '—'}</td><td className="td"><Receipt url={t.receipt} /></td></>}
                <td className="td">
                  <button className="btn-ghost px-2 py-1 text-xs" aria-expanded={!!open[t.id]} onClick={() => setOpen((o) => ({ ...o, [t.id]: !o[t.id] }))}>
                    {open[t.id] ? <ChevronUp size={14} /> : <ChevronDown size={14} />} Items
                  </button>
                </td>
              </tr>
              {open[t.id] && (
                <tr className="bg-cream-50"><td className="td" colSpan={head.length}>
                  <table className="w-full text-sm">
                    <thead><tr className="bg-cream-200"><th className="th">Product</th><th className="th">Qty</th><th className="th">Rate</th><th className="th text-right">Amount</th></tr></thead>
                    <tbody>{t.items.map((i) => (
                      <tr key={i.id} className="border-t border-brown-200/60"><td className="td">{i.productName}</td><td className="td">{i.quantity} {i.unit}</td>
                        <td className="td">{money(i.unitPrice)}</td><td className="td text-right">{money(i.total)}</td></tr>))}
                      <tr className="border-t border-brown-200 font-bold"><td className="td" colSpan={3}>Grand total</td><td className="td text-right">{money(t.total)}</td></tr>
                    </tbody>
                  </table>
                </td></tr>
              )}
            </Fragment>
          ))}
        </tbody>
      </table>
      {txns.length > limit && <p className="mt-2 text-xs text-brown-700">Showing the latest {limit} of {txns.length}.</p>}
    </div>
  );
}