import { useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { FILTERS, fmtDate } from '../utils/dateHelpers';

const DEFAULT = { key: 'thisMonth', start: '', end: '' };

export default function DateFilter() {
  const { filter, setFilter, range, notify } = useApp();
  const [s, setS] = useState(filter.start);
  const [e, setE] = useState(filter.end);

  const apply = () => {
    if (!s || !e) return notify('error', 'Choose both a start date and an end date.');
    if (s > e) return notify('error', 'Start date must be on or before the end date.');
    setFilter({ key: 'custom', start: s, end: e });
  };
  const reset = () => { setS(''); setE(''); setFilter(DEFAULT); };

  return (
    <div className="card space-y-3">
      <div className="flex items-center gap-2 font-semibold"><CalendarDays size={18} className="text-tea-500" /> Date range
        <span className="ml-auto text-xs font-normal text-brown-700">
          {range.start ? `${fmtDate(range.start)} – ${fmtDate(range.end)}` : 'All records'}
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        {FILTERS.map(([k, label]) => (
          <button key={k} onClick={() => (k === 'custom' ? setFilter({ key: 'custom', start: filter.start, end: filter.end }) : setFilter({ key: k, start: '', end: '' }))}
            className={`rounded-full px-3 py-1.5 text-sm font-medium border ${filter.key === k ? 'bg-brown-800 text-cream-100 border-brown-800' : 'bg-white border-brown-200 hover:bg-cream-200'}`}>
            {label}
          </button>
        ))}
      </div>
      {filter.key === 'custom' && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4 sm:items-end">
          <div><label className="label" htmlFor="sd">Start Date</label><input id="sd" type="date" className="input" value={s} onChange={(x) => setS(x.target.value)} /></div>
          <div><label className="label" htmlFor="ed">End Date</label><input id="ed" type="date" className="input" value={e} onChange={(x) => setE(x.target.value)} /></div>
          <button className="btn-primary" onClick={apply}>Apply Filter</button>
          <button className="btn-ghost" onClick={reset}>Reset Filter</button>
        </div>
      )}
    </div>
  );
}
