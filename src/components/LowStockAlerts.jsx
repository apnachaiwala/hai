import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useShop } from '../context/ShopContext';
import { isLow } from '../utils/shopLogic';

export default function LowStockAlerts() {
  const { products } = useShop();
  const tracked = products.filter((p) => p.trackStock);
  const low = tracked.filter(isLow);
  return (
    <div className="card">
      <h2 className="mb-2 font-display text-lg font-bold">Stock alerts</h2>
      {!tracked.length ? <p className="text-sm">No stock-tracked products yet.</p> : (
        <ul className="divide-y divide-brown-200/60">
          {tracked.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span className="flex items-center gap-2 font-medium">
                {isLow(p) ? <AlertTriangle size={18} className="text-red-600" /> : <CheckCircle2 size={18} className="text-leaf-600" />}
                {p.name} – {isLow(p) ? <b className="text-red-700">Low Stock</b> : 'Available'}
                <span className="text-sm font-normal text-brown-700">({p.stock} {p.unit}, min {p.minStock})</span>
              </span>
              {isLow(p) && <Link className="btn-primary px-3 py-1.5 text-sm" to={`/admin/purchases?product=${p.id}`}>Record purchase</Link>}
            </li>
          ))}
        </ul>
      )}
      {!!tracked.length && !low.length && <p className="mt-2 text-sm text-leaf-600">Everything is above its minimum stock.</p>}
    </div>
  );
}
