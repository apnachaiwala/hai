import { useMemo, useState } from 'react';
import { Coffee, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useShop } from '../context/ShopContext';
import { Loading, Empty, ErrorBox } from './Loading';

// Always 3 cards per row (mobile, tablet, desktop). Sizes shrink on small screens so nothing overflows.
function ProductCard({ p }) {
  const { money } = useApp();
  const [bad, setBad] = useState(false);
  return (
    <article className="flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-brown-200/60 bg-cream-50 shadow-sm sm:rounded-2xl">
      <div className="flex aspect-[4/3] w-full items-center justify-center bg-cream-200">
        {p.image && !bad
          ? <img src={p.image} alt={p.name} loading="lazy" className="h-full w-full object-cover" onError={() => setBad(true)} />
          : <Coffee className="h-7 w-7 text-tea-500 sm:h-12 sm:w-12" aria-hidden="true" />}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1 p-2 sm:p-4">
        <div className="flex min-w-0 flex-col gap-0.5 sm:flex-row sm:items-start sm:justify-between sm:gap-2">
          <h3 className="min-w-0 break-words font-display text-xs font-bold leading-tight sm:text-base lg:text-lg">{p.name}</h3>
          <p className="text-xs font-bold text-tea-600 sm:whitespace-nowrap sm:text-base lg:text-lg">{money(p.price)}</p>
        </div>
        {p.description && <p className="line-clamp-2 break-words text-[11px] leading-snug text-brown-700 sm:text-sm">{p.description}</p>}
        <span className={`mt-auto w-fit rounded-full px-2 py-0.5 text-[10px] font-semibold sm:px-3 sm:py-1 sm:text-xs ${p.available ? 'bg-leaf-500/15 text-leaf-600' : 'bg-red-100 text-red-700'}`}>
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
        <div className="grid grid-cols-3 items-stretch gap-2 sm:gap-4">{list.map((p) => <ProductCard key={p.id} p={p} />)}</div>
      )}
    </div>
  );
}