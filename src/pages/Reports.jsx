import { Download } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { sum, byDay, byWeek, byMonth, byEmployee, byProduct, toCSV } from '../utils/calculations';
import { todayISO } from '../utils/dateHelpers';
import DateFilter from '../components/DateFilter';
import { Loading, Empty, ErrorBox } from '../components/Loading';

function Section({ title, rows, money }) {
  return (
    <div className="card">
      <h2 className="mb-2 font-display text-lg font-bold">{title}</h2>
      {!rows.length ? <Empty /> : (
        <div className="overflow-x-auto"><table className="w-full">
          <thead className="bg-brown-800 text-cream-100"><tr><th className="th">Name</th><th className="th">Entries</th><th className="th">Total</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.key} className="border-b border-brown-200/60 odd:bg-white"><td className="td">{r.name}</td><td className="td">{r.count ?? ''}</td><td className="td font-semibold">{money(r.value)}</td></tr>
          ))}</tbody>
        </table></div>
      )}
    </div>
  );
}

export default function Reports() {
  const { filtered, range, money, loading, error, refresh, notify } = useApp();
  if (loading) return <Loading />;
  const total = sum(filtered);
  const daily = byDay(filtered, range).filter((d) => d.value > 0).reverse();
  const exportCSV = () => {
    if (!filtered.length) return notify('error', 'There are no records to export for this date range.');
    const url = URL.createObjectURL(new Blob(['\ufeff' + toCSV(filtered)], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = `apna-chai-dukan-expenses-${todayISO()}.csv`; a.click();
    URL.revokeObjectURL(url);
    notify('success', `Exported ${filtered.length} records.`);
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold sm:text-3xl">Reports</h1>
        <button className="btn-green" onClick={exportCSV}><Download size={18} /> Export CSV</button>
      </div>
      {error && <ErrorBox message={error} onRetry={refresh} />}
      <DateFilter />
      <div className="card flex flex-wrap justify-between gap-2 bg-brown-800 text-cream-100">
        <span>Report total (matches sum of the records below)</span><strong className="text-xl">{money(total)}</strong>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Daily summary" rows={daily} money={money} />
        <Section title="Weekly summary (Mon–Sun)" rows={byWeek(filtered).reverse()} money={money} />
        <Section title="Monthly summary" rows={byMonth(filtered).reverse()} money={money} />
        <Section title="Employee-wise spending" rows={byEmployee(filtered)} money={money} />
        <Section title="Product-wise spending" rows={byProduct(filtered)} money={money} />
      </div>
    </div>
  );
}
