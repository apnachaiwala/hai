import { useEffect, useMemo, useState } from 'react';
import { Loader2, Save, RotateCcw } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useShop } from '../context/ShopContext';
import { USE_DUMMY_DATA, TEAM_ROLES } from '../config';
import { Field } from './Field';
import FilePick from './FilePick';
import TeamProfiles from './TeamProfiles';

// Admin section of Settings. Data is saved by the Apps Script server (admin session required) into the Google Sheet.
export default function TeamManager() {
  const { notify } = useApp();
  const { publicView, saveTeam } = useShop();
  const saved = publicView.team;
  const savedKey = JSON.stringify(saved);
  const [draft, setDraft] = useState(saved);
  const [files, setFiles] = useState({});
  const [busy, setBusy] = useState(false);

  // When the saved data changes (loaded from the server, or just saved) start the form from it.
  useEffect(() => { setDraft(saved); setFiles({}); }, [savedKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Local preview links for photos chosen but not saved yet.
  const urls = useMemo(() => Object.fromEntries(Object.entries(files).filter(([, f]) => f).map(([k, f]) => [k, URL.createObjectURL(f)])), [files]);
  useEffect(() => () => Object.values(urls).forEach((u) => URL.revokeObjectURL(u)), [urls]);
  const preview = Object.fromEntries(TEAM_ROLES.map(({ key }) => [key, { ...draft[key], photo: urls[key] || draft[key].photo }]));

  const upd = (k, field) => (e) => setDraft({ ...draft, [k]: { ...draft[k], [field]: e.target.value } });

  const save = async () => {
    if (busy) return;
    for (const { key, label } of TEAM_ROLES) {
      const p = (draft[key].photo || '').trim();
      if (p && !/^https:\/\//.test(p)) return notify('error', `${label}: the photo link must start with https://`);
    }
    setBusy(true);
    try { await saveTeam(draft, files); notify('success', 'Team profiles saved.'); }
    catch (e) { notify('error', e.message || 'Could not save team profiles.'); }
    finally { setBusy(false); }
  };

  return (
    <section className="card space-y-5" aria-labelledby="team-mgr">
      <div>
        <h2 id="team-mgr" className="font-display text-xl font-bold">Manage Team Profiles</h2>
        <p className="text-sm text-brown-700">
          {USE_DUMMY_DATA
            ? 'Demo mode: changes last only until you refresh the page. In live mode they are saved to your Google Sheet and show on every device.'
            : 'Saved to your Google Sheet (Admin Settings tab) and shown on the public About Us page on every device.'}
        </p>
      </div>

      {TEAM_ROLES.map(({ key, label }) => (
        <fieldset key={key} className="grid gap-3 rounded-xl border border-brown-200 bg-white p-3 sm:grid-cols-2">
          <legend className="px-2 font-display text-lg font-bold">{label}</legend>
          <Field label="Full name" id={`tn-${key}`}><input id={`tn-${key}`} className="input" maxLength={80} value={draft[key].name} onChange={upd(key, 'name')} placeholder="NEED TO UPDATE" /></Field>
          <Field label="Designation" id={`tt-${key}`}><input id={`tt-${key}`} className="input" maxLength={60} value={draft[key].title} onChange={upd(key, 'title')} /></Field>
          <Field label="Short description (optional)" id={`td-${key}`} className="sm:col-span-2">
            <textarea id={`td-${key}`} className="input min-h-[80px]" maxLength={300} value={draft[key].description} onChange={upd(key, 'description')} />
          </Field>
          <Field label="Photo link (https://…)" id={`tp-${key}`} className="sm:col-span-2">
            <input id={`tp-${key}`} className="input" value={draft[key].photo.startsWith('blob:') ? '' : draft[key].photo} onChange={upd(key, 'photo')} placeholder="NEED TO UPDATE – or upload below" />
          </Field>
          <div className="sm:col-span-2">
            <p className="label">Or upload a photo (JPG/PNG, shown publicly)</p>
            <FilePick id={`team-photo-${key}`} file={files[key] || null} onChange={(f) => setFiles({ ...files, [key]: f })} imagesOnly label="Choose photo" />
          </div>
        </fieldset>
      ))}

      <div>
        <h3 className="mb-2 font-display text-lg font-bold">Preview (what visitors will see)</h3>
        <TeamProfiles team={preview} />
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary" onClick={save} disabled={busy}>{busy ? <><Loader2 className="animate-spin" /> Saving…</> : <><Save size={18} /> Save team profiles</>}</button>
        <button type="button" className="btn-ghost" onClick={() => { setDraft(saved); setFiles({}); }} disabled={busy}><RotateCcw size={16} /> Discard changes</button>
      </div>
    </section>
  );
}