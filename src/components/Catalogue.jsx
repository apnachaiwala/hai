import { useMemo, useState } from 'react';
import { Coffee, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useShop } from '../context/ShopContext';
import { Loading, Empty, ErrorBox } from './Loading';

function ProductCard({ p }) {
  const { money } = useApp();
  const [bad, setBad] = useState(false);
  return (
    <article className="card flex flex-col overflow-hidden p-0">
      <div className="flex aspect-[4/3] items-center justify-center bg-cream-200">
        {p.image && !bad ? <img src={p.image} alt={p.name} loading="lazy" className="h-full w-full object-cover" onError={() => setBad(true)} /> : <Coffee size={48} className="text-tea-500" />}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-lg font-bold">{p.name}</h3>
          <p className="whitespace-nowrap text-lg font-bold text-tea-600">{money(p.price)}</p>
        </div>
        {p.description && <p className="text-sm text-brown-700">{p.description}</p>}
        <span className={`mt-auto w-fit rounded-full px-3 py-1 text-xs font-semibold ${p.available ? 'bg-leaf-500/15 text-leaf-600' : 'bg-red-100 text-red-700'}`}>
          {p.available ? 'Available' : 'Unavailable'}
        </span>
      </div>
    </article>
  );
}

export default function Catalogue({ filters = false }) {
  const { publicView, loadingPub, pubError, loadPublic } = useShop();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('All');
  const cats = useMemo(() => ['All', ...new Set(publicView.products.map((p) => p.category).filter(Boolean))], [publicView.products]);
  const list = publicView.products.filter((p) => (cat === 'All' || p.category === cat) && p.name.toLowerCase().includes(q.trim().toLowerCase()));

  if (loadingPub) return <Loading text="Loading menu…" />;
  if (pubError) return <ErrorBox message={pubError} onRetry={loadPublic} />;
  return (
    <div className="space-y-4">
      {filters && (
        <div className="space-y-3">
          <div className="relative"><Search size={18} className="absolute left-3 top-3 text-brown-700" />
            <input className="input pl-10" placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search products" /></div>
          <div className="flex flex-wrap gap-2">{cats.map((c) => (
            <button key={c} onClick={() => setCat(c)} className={`rounded-full border px-3 py-1.5 text-sm font-medium ${cat === c ? 'border-brown-800 bg-brown-800 text-cream-100' : 'border-brown-200 bg-white'}`}>{c}</button>))}
          </div>
        </div>
      )}
      {!list.length ? <div className="card"><Empty text="No products to show yet." hint="Please check back soon." /></div> : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{list.map((p) => <ProductCard key={p.id} p={p} />)}</div>
      )}
    </div>
  );
}
