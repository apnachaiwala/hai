import { Link } from 'react-router-dom';
import { IndianRupee, TrendingUp, Boxes, AlertTriangle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useShop } from '../context/ShopContext';
import { USE_DUMMY_DATA } from '../config';
import { computeProfit, isLow, r2 } from '../utils/shopLogic';
import { getRange } from '../utils/dateHelpers';
import SummaryCard from '../components/SummaryCard';
import LowStockAlerts from '../components/LowStockAlerts';
import { Loading, ErrorBox } from '../components/Loading';

export default function AdminDashboard() {
  const { money, expenses } = useApp();
  const { products, sales, purchases, inventory, loading, error, loadAdmin } = useShop();
  if (loading) return <Loading />;
  const today = computeProfit({ sales, purchases, expenses, range: getRange('today') });
  const month = computeProfit({ sales, purchases, expenses, range: getRange('thisMonth') });
  const invValue = r2(inventory.reduce((s, i) => s + Math.max(i.value, 0), 0));
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-bold sm:text-3xl">Admin Dashboard</h1>
      {USE_DUMMY_DATA && <div className="rounded-xl border border-tea-500 bg-tea-500/10 p-3 text-sm">Demo mode: sample data only. Nothing is saved to Google Sheets.</div>}
      {error && <ErrorBox message={error} onRetry={loadAdmin} />}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard icon={IndianRupee} label="Today's Sales" value={money(today.revenue)} />
        <SummaryCard icon={TrendingUp} tone="leaf" label="This Month's Net Profit" value={money(month.net)} note={month.estimated ? 'Estimated (see Profit Analytics)' : undefined} />
        <SummaryCard icon={Boxes} tone="brown" label="Inventory Value" value={money(invValue)} />
        <SummaryCard icon={AlertTriangle} label="Low Stock Items" value={products.filter(isLow).length} />
      </div>
      <LowStockAlerts />
      <div className="flex flex-wrap gap-2">
        <Link className="btn-primary" to="/admin/sales">Record a sale</Link>
        <Link className="btn-green" to="/admin/purchases">Record a purchase</Link>
        <Link className="btn-ghost" to="/admin/expenses/add">Add expense</Link>
        <Link className="btn-ghost" to="/admin/profit">Profit Analytics</Link>
      </div>
    </div>
  );
}
