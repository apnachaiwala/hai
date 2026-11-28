import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { useShop } from '../context/ShopContext';
import LowStockAlerts from '../components/LowStockAlerts';
import { Loading, Empty, ErrorBox } from '../components/Loading';
import { isLow, r2 } from '../utils/shopLogic';

export default function Inventory() {
  const { money } = useApp();
  const { products, inventory, loading, error, loadAdmin } = useShop();
  if (loading) return <Loading />;
  const rows = products.filter((p) => p.trackStock).map((p) => ({ p, inv: inventory.find((i) => i.productId === p.id) }));
  const total = r2(rows.reduce((s, { inv }) => s + Math.max(inv?.value || 0, 0), 0));
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-bold sm:text-3xl">Inventory</h1>
      {error && <ErrorBox message={error} onRetry={loadAdmin} />}
      <LowStockAlerts />
      <div className="card overflow-x-auto">
        <p className="mb-2 font-semibold">Stock value at average cost: {money(total)}</p>
        {!rows.length ? <Empty text="No stock-tracked products." hint="Tick “Track stock” on a product." /> : (
          <table className="w-full"><thead className="bg-brown-800 text-cream-100"><tr>{['Product', 'On hand', 'Minimum', 'Avg cost', 'Value', 'Cost basis', ''].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
            <tbody>{rows.map(({ p, inv }) => (
              <tr key={p.id} className="border-b border-brown-200/60 odd:bg-white">
                <td className="td font-semibold">{p.name}</td><td className={`td ${isLow(p) ? 'font-bold text-red-700' : ''}`}>{p.stock} {p.unit}</td><td className="td">{p.minStock}</td>
                <td className="td">{money(inv?.avgCost || 0)}</td><td className="td">{money(inv?.value || 0)}</td>
                <td className="td text-xs">{inv?.basis === 'purchases' ? 'Recorded purchases' : 'Opening stock (estimate)'}</td>
                <td className="td"><Link className="btn-ghost px-2 py-1 text-sm" to={`/admin/purchases?product=${p.id}`}>Add stock</Link></td></tr>))}</tbody></table>
        )}
      </div>
    </div>
  );
}
