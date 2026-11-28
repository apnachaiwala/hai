import { useEffect, useState } from 'react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { IndianRupee, Package, TrendingUp, Wallet, PiggyBank, ShoppingBag, Download, AlertTriangle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useShop } from '../context/ShopContext';
import { USE_DUMMY_DATA } from '../config';
import { computeProfit, monthlySeries, rowsToCSV, downloadCSV, r2 } from '../utils/shopLogic';
import { todayISO } from '../utils/dateHelpers';
import DateFilter from '../components/DateFilter';
import SummaryCard from '../components/SummaryCard';
import ExpensePieChart from '../components/ExpensePieChart';
import ExpenseBarChart from '../components/ExpenseBarChart';
import { Loading, Empty, ErrorBox } from '../components/Loading';

const Panel = ({ title, children }) => (<div className="card"><h2 className="mb-2 font-display text-lg font-bold">{title}</h2>{children}</div>);
const axes = (<><CartesianGrid strokeDasharray="3 3" stroke="#D7C4B7" /><XAxis dataKey="name" tick={{ fontSize: 12 }} interval="preserveStartEnd" /><YAxis tick={{ fontSize: 12 }} width={55} /></>);

export default function ProfitAnalytics() {
  const { expenses, range, money, notify, loading: expLoading } = useApp();
  const { sales, purchases, loading, error, loadAdmin, serverProfit } = useShop();
  const [check, setCheck] = useState('');
  const p = computeProfit({ sales, purchases, expenses, range });

  useEffect(() => { // live mode: ask the server to calculate the same totals and compare
    if (USE_DUMMY_DATA || loading) return;
    serverProfit(range.start, range.end).then((s) => setCheck(Math.abs(s.net - p.net) < 1 && Math.abs(s.revenue - p.revenue) < 1 ? 'ok' : 'diff')).catch(() => setCheck(''));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range.start, range.end, sales.length, expenses.length, loading]);

  if (loading || expLoading) return <Loading />;
  const tooltip = <Tooltip formatter={(v) => money(v)} />;
  const exportCSV = () => {
    if (!p.products.length) return notify('error', 'No sales in this date range to export.');
    downloadCSV(rowsToCSV(['product', 'quantity sold', 'sales revenue', 'purchase cost (COGS)', 'gross profit', 'operating expense allocation', 'net profit'],
      p.products.map((r) => [r.name, r.qty, r.revenue, r.cogs, r.gross, r.opexShare, r.net])), `profit-report-${todayISO()}.csv`);
    notify('success', 'Profit report exported.');
  };
  const monthly = monthlySeries(sales, expenses);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-2xl font-bold sm:text-3xl">Profit Analytics</h1>
        <button className="btn-green" onClick={exportCSV}><Download size={18} /> Export CSV</button>
      </div>
      {error && <ErrorBox message={error} onRetry={loadAdmin} />}
      <DateFilter />
      {p.estimated && <div className="flex gap-2 rounded-xl border border-tea-500 bg-tea-500/10 p-3 text-sm"><AlertTriangle className="shrink-0 text-tea-600" size={18} />
        <span><b>Estimated profit.</b> Some sales in this period used opening-stock cost (the purchase price typed on the product) because no purchase record existed. Record purchases to make it exact.</span></div>}
      {check === 'diff' && <p className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800">The server’s calculation differs from this screen. Reload the data; if it persists check the Sales and Expense tabs.</p>}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <SummaryCard icon={IndianRupee} label="Total Sales Revenue" value={money(p.revenue)} />
        <SummaryCard icon={ShoppingBag} tone="brown" label="Cost of Goods Sold" value={money(p.cogs)} note="Weighted average cost" />
        <SummaryCard icon={TrendingUp} tone="leaf" label="Gross Profit" value={money(p.gross)} note="Revenue − COGS" />
        <SummaryCard icon={Wallet} tone="brown" label="Other (Operating) Expenses" value={money(p.opex)} note="From the Expenses sheet" />
        <SummaryCard icon={PiggyBank} tone="leaf" label={p.estimated ? 'Net Profit (estimated)' : 'Net Profit'} value={money(p.net)} note="Gross − expenses" />
        <SummaryCard icon={Package} label="Total Products Sold" value={r2(p.units)} note="Units" />
      </div>
      {!p.S.length ? <div className="card"><Empty text="No sales in this period." hint="Record a sale or change the date range." /></div> : (
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel title="Daily Revenue vs Profit"><ResponsiveContainer width="100%" height={280}><BarChart data={p.daily}>{axes}{tooltip}<Legend />
            <Bar dataKey="revenue" name="Revenue" fill="#E07B27" radius={[4, 4, 0, 0]} /><Bar dataKey="profit" name="Net profit" fill="#4C8C4A" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></Panel>
          <Panel title="Product-wise Profit"><ExpensePieChart data={p.products.filter((r) => r.gross > 0).map((r) => ({ name: r.name, value: r.gross }))} /><p className="text-xs">Gross profit per product.</p></Panel>
          <Panel title="Monthly Revenue and Net Profit"><ResponsiveContainer width="100%" height={280}><LineChart data={monthly}>{axes}{tooltip}<Legend />
            <Line type="monotone" dataKey="revenue" name="Revenue" stroke="#E07B27" strokeWidth={2} /><Line type="monotone" dataKey="net" name="Net profit" stroke="#4C8C4A" strokeWidth={2} /></LineChart></ResponsiveContainer><p className="text-xs">All months on record.</p></Panel>
          <Panel title="Employee-wise Sales"><ExpenseBarChart data={p.employees} color="#3E2723" /></Panel>
          <Panel title="Purchase Cost vs Sales Revenue"><ResponsiveContainer width="100%" height={280}><BarChart data={p.daily}>{axes}{tooltip}<Legend />
            <Bar dataKey="purchases" name="Purchase cost" fill="#3E2723" radius={[4, 4, 0, 0]} /><Bar dataKey="revenue" name="Sales revenue" fill="#E07B27" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></Panel>
          <Panel title="Daily Sales Quantity"><ResponsiveContainer width="100%" height={280}><LineChart data={p.daily}>{axes}<Tooltip /><Line type="monotone" dataKey="qty" name="Units sold" stroke="#4C8C4A" strokeWidth={2} dot={false} /></LineChart></ResponsiveContainer></Panel>
        </div>
      )}
      <div className="card overflow-x-auto">
        <h2 className="mb-2 font-display text-lg font-bold">Detailed profit report</h2>
        {!p.products.length ? <Empty text="No sales to report." /> : (
          <table className="w-full"><thead className="bg-brown-800 text-cream-100"><tr>{['Product', 'Qty sold', 'Revenue', 'Purchase cost (COGS)', 'Gross profit', 'Expense allocation', 'Net profit'].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
            <tbody>{p.products.map((r) => (
              <tr key={r.key} className="border-b border-brown-200/60 odd:bg-white"><td className="td font-semibold">{r.name}</td><td className="td">{r.qty}</td><td className="td">{money(r.revenue)}</td><td className="td">{money(r.cogs)}</td>
                <td className="td">{money(r.gross)}</td><td className="td">{money(r.opexShare)}</td><td className={`td font-semibold ${r.net < 0 ? 'text-red-700' : ''}`}>{money(r.net)}</td></tr>))}
              <tr className="bg-cream-200 font-bold"><td className="td">Total</td><td className="td">{r2(p.units)}</td><td className="td">{money(p.revenue)}</td><td className="td">{money(p.cogs)}</td><td className="td">{money(p.gross)}</td><td className="td">{money(p.opex)}</td><td className="td">{money(p.net)}</td></tr></tbody></table>
        )}
        <p className="mt-2 text-xs text-brown-700">Operating expenses are shared between products by their share of revenue. Product rows add up to the totals.</p>
      </div>
    </div>
  );
}
