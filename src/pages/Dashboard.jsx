import { IndianRupee, CalendarDays, CalendarRange, Wallet, Receipt, TrendingUp } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { USE_DUMMY_DATA } from '../config';
import { periodTotals, sum, avgPerDay, byProduct, byEmployee, byDay, byMonth } from '../utils/calculations';
import DateFilter from '../components/DateFilter';
import SummaryCard from '../components/SummaryCard';
import ExpensePieChart from '../components/ExpensePieChart';
import ExpenseBarChart from '../components/ExpenseBarChart';
import { Loading, Empty, ErrorBox } from '../components/Loading';

const Panel = ({ title, children }) => (<div className="card"><h2 className="mb-2 font-display text-lg font-bold">{title}</h2>{children}</div>);

export default function Dashboard() {
  const { expenses, filtered, range, money, loading, error, refresh } = useApp();
  if (loading) return <Loading text="Loading expenses from Google Sheets…" />;
  const p = periodTotals(expenses);
  const empty = <Empty />;
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-bold sm:text-3xl">Dashboard</h1>
      {USE_DUMMY_DATA && <div className="rounded-xl border border-tea-500 bg-tea-500/10 p-3 text-sm">Demo mode: these are sample records, not your Google Sheet. Set USE_DUMMY_DATA = false in src/config.js to go live.</div>}
      {error && <ErrorBox message={error} onRetry={refresh} />}
      <DateFilter />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <SummaryCard icon={IndianRupee} label="Today's Expenses" value={money(p.today)} />
        <SummaryCard icon={CalendarDays} label="This Week's Expenses" value={money(p.week)} note="Monday to today" />
        <SummaryCard icon={CalendarRange} label="This Month's Expenses" value={money(p.month)} />
        <SummaryCard icon={Wallet} tone="leaf" label="Total Expenses" value={money(sum(filtered))} note="Selected date range" />
        <SummaryCard icon={Receipt} tone="leaf" label="Total Transactions" value={filtered.length} note="Selected date range" />
        <SummaryCard icon={TrendingUp} tone="brown" label="Average Expense Per Day" value={money(avgPerDay(filtered, range))} note="Selected date range" />
      </div>
      {!filtered.length ? <div className="card">{empty}</div> : (
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel title="Expense by Product"><ExpensePieChart data={byProduct(filtered)} /></Panel>
          <Panel title="Daily Expenses"><ExpenseBarChart data={byDay(filtered, range)} /></Panel>
          <Panel title="Employee-wise Expenses"><ExpenseBarChart data={byEmployee(filtered)} color="#4C8C4A" /></Panel>
          <Panel title="Monthly Expense Trend"><ExpenseBarChart data={byMonth(expenses)} color="#3E2723" /><p className="text-xs text-brown-700">Shows all months in your records.</p></Panel>
        </div>
      )}
    </div>
  );
}
