import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { USE_DUMMY_DATA, DEFAULT_SETTINGS } from '../config';
import { dummyExpenses } from '../data/dummyData';
import { fetchExpenses, saveExpense, fileToBase64, apiLogin, adminCall, AuthError } from '../services/api';
import { getRange, inRange } from '../utils/dateHelpers';
import { makeBill } from '../utils/calculations';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

const KEY = 'acd_settings_v1';
const SKEY = 'acd_session_v1'; // sessionStorage: cleared when the tab closes
const loadSettings = () => { try { return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return DEFAULT_SETTINGS; } };
const readSession = () => { try { return JSON.parse(sessionStorage.getItem(SKEY)); } catch { return null; } };
const URL_OK = /^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/;

export function AppProvider({ children }) {
  const [settings, setSettings] = useState(loadSettings);
  const [session, setSessionState] = useState(readSession);
  const [expenses, setExpenses] = useState(USE_DUMMY_DATA ? dummyExpenses : []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);
  const [filter, setFilter] = useState({ key: 'thisMonth', start: '', end: '' });

  const token = session?.token || null;
  const isAdmin = !!token;
  const configured = URL_OK.test(settings.endpoint || '');
  const notify = useCallback((type, msg) => setToast({ type, msg, id: Date.now() }), []);
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(t);
  }, [toast]);

  const setSession = (s) => { setSessionState(s); if (s) sessionStorage.setItem(SKEY, JSON.stringify(s)); else sessionStorage.removeItem(SKEY); };

  const logout = useCallback((msg) => {
    if (!USE_DUMMY_DATA && token && configured) adminCall(settings.endpoint, token, 'logout').catch(() => {});
    setSession(null);
    if (!USE_DUMMY_DATA) setExpenses([]);
    if (msg) notify('error', msg);
  }, [token, configured, settings.endpoint, notify]);

  const login = async (password) => {
    if (USE_DUMMY_DATA) { // demo only: the real password is checked on the server, never in this code
      if (password !== 'demo') throw new Error('Incorrect password. Please try again.');
      return setSession({ token: 'demo', minutes: 30 });
    }
    if (!configured) throw new Error('The Google Apps Script URL is not set yet.');
    const r = await apiLogin(settings.endpoint, password);
    setSession({ token: r.token, minutes: r.sessionMinutes });
  };

  // Wrap every admin request: if the server says the session ended, log out locally.
  const guard = useCallback(async (fn) => {
    try { return await fn(); } catch (e) {
      if (e instanceof AuthError) logout('Your admin session ended. Please log in again.');
      throw e;
    }
  }, [logout]);

  // Auto logout after inactivity (the server enforces the same rule on its side).
  useEffect(() => {
    if (!session) return undefined;
    const ms = (session.minutes || 30) * 60000;
    const go = () => logout('You were logged out because of inactivity.');
    let t = setTimeout(go, ms);
    const reset = () => { clearTimeout(t); t = setTimeout(go, ms); };
    const ev = ['click', 'keydown', 'touchstart'];
    ev.forEach((e) => window.addEventListener(e, reset));
    return () => { clearTimeout(t); ev.forEach((e) => window.removeEventListener(e, reset)); };
  }, [session, logout]);

  const refresh = useCallback(async () => {
    if (USE_DUMMY_DATA || !token) return;
    if (!configured) { setError('Google Apps Script URL is not set. Open Settings and paste your Web App URL.'); return; }
    setLoading(true); setError('');
    try { setExpenses(await guard(() => fetchExpenses(settings.endpoint, token))); }
    catch (e) { setError(e.message || 'Could not load expenses.'); }
    finally { setLoading(false); }
  }, [configured, settings.endpoint, token, guard]);
  useEffect(() => { refresh(); }, [refresh]);

  const saveSettings = (next) => { const m = { ...settings, ...next }; setSettings(m); localStorage.setItem(KEY, JSON.stringify(m)); };
  const resetSettings = () => { localStorage.removeItem(KEY); setSettings(DEFAULT_SETTINGS); };

  // data = { clientId, date, employee, items: [{ product, quantity, unit, rate }] } – one bill with many products.
  // The server recalculates every amount and the grand total; the client total is only for display.
  const addExpense = async (data, file) => {
    if (USE_DUMMY_DATA) {
      const bill = makeBill({ id: `demo-bill-${Date.now()}`, date: data.date, employee: data.employee, items: data.items, receipt: file ? '(demo receipt)' : '' });
      setExpenses((p) => [bill, ...p]);
      return;
    }
    if (!configured) throw new Error('Set the Google Apps Script URL in Settings first.');
    const payload = { ...data };
    if (file) payload.receipt = { name: file.name, mimeType: file.type, data: await fileToBase64(file) };
    await guard(() => saveExpense(settings.endpoint, token, payload));
    await refresh();
  };

  const range = useMemo(() => getRange(filter.key, filter), [filter]);
  const filtered = useMemo(() => expenses.filter((e) => inRange(e.date, range)), [expenses, range]);
  const money = useCallback((n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: settings.currency || 'INR', maximumFractionDigits: 2 }).format(n || 0), [settings.currency]);

  return (
    <Ctx.Provider value={{ settings, saveSettings, resetSettings, expenses, filtered, range, filter, setFilter, loading, error, refresh, addExpense, money, notify, toast, setToast, configured, token, isAdmin, login, logout, guard }}>
      {children}
    </Ctx.Provider>
  );
}