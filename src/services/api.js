// Talks to the Google Apps Script web app. No keys are stored here.
// POST uses Content-Type text/plain so the browser skips the CORS pre-flight request.
// The admin token travels in the POST body only (never in the URL) and is never logged.
export class AuthError extends Error {}

async function parse(res) {
  let json;
  try { json = await res.json(); } catch { throw new Error('Unexpected reply from Google Apps Script. Check the Web App URL and that access is set to "Anyone".'); }
  if (!json.success) throw json.code === 'AUTH' ? new AuthError(json.error) : new Error(json.error || 'Request failed');
  return json.data;
}
const post = async (url, body) => parse(await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) }));

// Public menu only: loaded with JSONP (a <script> tag) so the browser never applies CORS to it.
// Admin calls below stay on fetch + POST. The server only answers JSONP for getPublicProducts.
export function getPublic(url, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    const cb = `acdJsonp_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
    const script = document.createElement('script');
    let finished = false;
    const finish = (fn, arg) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      script.remove();
      window[cb] = () => { delete window[cb]; }; // swallow a late reply after a timeout, then clean up
      if (fn === resolve) delete window[cb];
      fn(arg);
    };
    const timer = setTimeout(() => finish(reject, new Error('The menu took too long to load. Please check your internet and try again.')), timeoutMs);
    window[cb] = (res) => {
      if (res && res.success && res.data && Array.isArray(res.data.products)) finish(resolve, res.data);
      else finish(reject, new Error((res && res.error) || 'Could not load the menu.'));
    };
    script.onerror = () => finish(reject, new Error('Could not reach the menu service. Check the Web App URL and that access is set to "Anyone".'));
    script.async = true;
    script.src = `${url}?action=getPublicProducts&callback=${cb}`;
    document.head.appendChild(script);
  });
}

export const apiLogin = (url, password) => post(url, { action: 'login', password });
export const adminCall = (url, token, action, payload = {}) => post(url, { ...payload, action, token });

export async function fetchExpenses(url, token) {
  const rows = await adminCall(url, token, 'getExpenses');
  return rows
    .map((r) => ({ id: `row-${r.rowNumber}`, rowNumber: r.rowNumber, date: String(r.date || ''), employee: String(r.employee || ''), product: String(r.product || ''),
      quantity: Number(r.quantity) || 0, price: Number(r.price) || 0, receipt: String(r.receipt || '') }))
    .filter((r) => /^\d{4}-\d{2}-\d{2}$/.test(r.date));
}
export const fetchEmployees = (url, token) => adminCall(url, token, 'getEmployees');
export const saveExpense = (url, token, payload) => adminCall(url, token, 'addExpense', payload);

export const fileToBase64 = (file) => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(String(r.result).split(',')[1]);
  r.onerror = () => reject(new Error('Could not read the file.'));
  r.readAsDataURL(file);
});
