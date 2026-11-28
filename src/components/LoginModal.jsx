import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, Lock } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { USE_DUMMY_DATA } from '../config';

export default function LoginModal({ onClose }) {
  const { login } = useApp();
  const nav = useNavigate();
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setErr('');
    try { await login(pw); onClose(); nav('/admin'); }
    catch (x) { setErr(x.message || 'Incorrect password. Please try again.'); setPw(''); }
    finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label="Admin login">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-3">
        <h2 className="flex items-center gap-2 font-display text-xl font-bold"><Lock size={20} className="text-tea-500" /> Admin login</h2>
        <input type="password" autoFocus autoComplete="current-password" className="input" placeholder="Password" value={pw} onChange={(e) => setPw(e.target.value)} aria-label="Admin password" />
        {err && <p className="text-sm font-semibold text-red-700" role="alert">{err}</p>}
        {USE_DUMMY_DATA && <p className="text-xs text-brown-700">Demo mode: the demo password is <b>demo</b>. In live mode the password is checked only on your Google server.</p>}
        <div className="flex gap-2">
          <button type="button" className="btn-ghost flex-1" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary flex-1" disabled={busy || !pw}>{busy ? <Loader2 className="animate-spin" /> : 'Log in'}</button>
        </div>
      </form>
    </div>
  );
}
