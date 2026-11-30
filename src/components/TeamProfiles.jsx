import { useState } from 'react';
import { User } from 'lucide-react';
import { TEAM_ROLES } from '../config';

// Circular photo. If there is no photo (or it fails to load) a placeholder circle is shown.
function Photo({ src, name }) {
  const [bad, setBad] = useState(false);
  return (
    <div className="mx-auto h-28 w-28 overflow-hidden rounded-full border-4 border-tea-500 bg-brown-800 shadow sm:h-32 sm:w-32">
      {src && !bad ? (
        <img src={src} alt={name ? `Photo of ${name}` : ''} loading="lazy" className="h-full w-full object-cover" onError={() => setBad(true)} />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-cream-100" aria-hidden="true">
          {name ? <span className="font-display text-4xl font-bold">{name.trim().charAt(0).toUpperCase()}</span> : <User size={48} />}
        </div>
      )}
    </div>
  );
}

// team = { founder: {name,title,description,photo}, cofounder: {...}, ceo: {...} }
export default function TeamProfiles({ team }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {TEAM_ROLES.map(({ key, label }) => {
        const m = team[key] || {};
        return (
          <article key={key} className="card text-center transition hover:-translate-y-1 hover:shadow-md motion-reduce:transform-none motion-reduce:transition-none">
            <Photo key={m.photo || 'none'} src={m.photo} name={m.name} />
            <h3 className={`mt-3 break-words font-display text-lg font-bold ${m.name ? '' : 'text-brown-700/60'}`}>{m.name || 'Name coming soon'}</h3>
            <p className="text-sm font-semibold text-tea-600">{m.title || label}</p>
            {m.description && <p className="mt-2 break-words text-sm text-brown-700">{m.description}</p>}
          </article>
        );
      })}
    </div>
  );
}