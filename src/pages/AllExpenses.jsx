import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { sum } from '../utils/calculations';
import DateFilter from '../components/DateFilter';
import ExpenseTable from '../components/ExpenseTable';
import { Loading, ErrorBox } from '../components/Loading';

export default function AllExpenses() {
  const { filtered, settings, money, loading, error, refresh } = useApp();
  const [q, setQ] = useState('');
  const [emp, setEmp] = useState('all');
  const [sort, setSort] = useState('date-desc');

  const rows = useMemo(() => {
    const list = filtered.filter((e) =>
      e.product.toLowerCase().includes(q.trim().toLowerCase()) && (emp === 'all' || e.employee.toLowerCase() === emp.toLowerCase()));
    const [k, dir] = sort.split('-');
    return [...list].sort((a, b) => (k === 'date' ? a.date.localeCompare(b.date) : a.price - b.price) * (dir === 'asc' ? 1 : -1));
  }, [filtered, q, emp, sort]);

  if (loading) return <Loading />;
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-bold sm:text-3xl">All Expenses</h1>
      {error && <ErrorBox message={error} onRetry={refresh} />}
      <DateFilter />
      <div className="card grid gap-3 sm:grid-cols-3">
        <div className="relative"><Search size={18} className="absolute left-3 top-3 text-brown-700" />
          <input className="input pl-10" placeholder="Search product" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search by product" /></div>
        <select className="input" value={emp} onChange={(e) => setEmp(e.target.value)} aria-label="Filter by employee">
          <option value="all">All employees</option>{settings.employees.map((n) => <option key={n}>{n}</option>)}
        </select>
        <select className="input" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
          <option value="date-desc">Date: newest first</option><option value="date-asc">Date: oldest first</option>
          <option value="price-desc">Price: high to low</option><option value="price-asc">Price: low to high</option>
        </select>
      </div>
      <div className="card">
        <p className="mb-3 font-semibold">{rows.length} records · Total {money(sum(rows))}</p>
        <ExpenseTable rows={rows} />
      </div>
    </div>
  );
}
