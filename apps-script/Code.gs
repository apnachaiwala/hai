/**
 * Apna Chai Dukan – Google Apps Script backend (v2: shop management)
 * Paste into your Apps Script project, fill the NEED TO UPDATE values, run setupSheets() once, deploy as Web App.
 *
 * PUBLIC (no login):  GET ?action=getPublicProducts[&callback=acdJsonp_xxx] (JSONP) -> product name, image, description, SELLING price, availability only.
 * Team profiles for the About Us page are part of the public menu response (names/titles/descriptions/photo links only).
 * EVERYTHING ELSE:    POST with a session token from login. Expenses, purchase prices, sales, profit are never public.
 */

// NEED TO UPDATE: Replace with your Google Spreadsheet ID
const SPREADSHEET_ID = '1pwsVEcALJ9yolCeaS0Dy6c_DyzzloOW-HT9CGSpeIuo';
// NEED TO UPDATE: Replace with your Google Sheet tab name (the existing expense tab)
const SHEET_NAME = 'Daily Expense';
// NEED TO UPDATE: Replace with your Google Drive folder ID (private receipts folder "Apna Chai Dukan Receipts")
const DRIVE_FOLDER_ID = '1opSwWYsQyx6nT6NaMLagtox76FqSKAp7';
// NEED TO UPDATE: Replace with a Drive folder ID for product photos (these are made viewable by anyone on purpose – they are shown on the public menu)
const PRODUCT_IMAGE_FOLDER_ID = '1xo1vUAxutKJugBPug5joHE94YE_3BcxM';

// NEED TO UPDATE: Configure admin password in Google Apps Script PropertiesService.
// Project Settings (gear icon) > Script properties > Add:
//   ADMIN_PASSWORD         = the password you want (required; never write it in this file or in GitHub)
//   ADMIN_SESSION_MINUTES  = inactivity timeout in minutes (optional, default 30, max 360)

const RECEIPT_SHARING = 'PRIVATE'; // or 'ANYONE_WITH_LINK'
const TZ = 'Asia/Kolkata';
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'application/pdf': 'pdf' };
const UNITS = ['Piece', 'Cup', 'Liter', 'Kg', 'Packet'];
const PAYMENTS = ['Cash', 'UPI', 'Other'];
const FALLBACK_EMPLOYEES = ['Mohan', 'Dharam', 'Aadarsh', 'unknown'];
const EXPENSE_UNITS = ['Piece', 'Litre', 'Kg', 'Gram', 'Packet', 'Box', 'Dozen'];
const MAX_BILL_ITEMS = 50;
const MAX_GALLERY = 50;

const TAB = { products: 'Products', sales: 'Sales', purchases: 'Purchases', inventory: 'Inventory', settings: 'Admin Settings', bills: 'Expense Bills', items: 'Expense Items',
  salesBills: 'Sales Bills', purchaseBills: 'Purchase Bills', gallery: 'About Gallery' };
const HEAD = {
  products: ['product_id', 'product_name', 'category', 'purchase_price', 'selling_price', 'unit', 'available_stock', 'minimum_stock', 'image_url', 'status', 'description', 'track_stock'],
  sales: ['sale_id', 'sale_date', 'product_id', 'product_name', 'quantity', 'unit_price', 'total_amount', 'payment_method', 'employee_name', 'price_override', 'cogs_unit_cost', 'cogs_total', 'cost_basis', 'stock_override', 'bill_id', 'unit'],
  purchases: ['purchase_id', 'purchase_date', 'product_id', 'product_name', 'quantity', 'unit_purchase_price', 'total_cost', 'supplier', 'receipt', 'bill_id', 'unit'],
  inventory: ['product_id', 'product_name', 'quantity_on_hand', 'avg_cost', 'stock_value', 'cost_basis', 'updated_at'],
  settings: ['key', 'value'],
  bills: ['bill_id', 'date', 'employee_name', 'grand_total', 'receipt_url', 'created_at'],
  items: ['item_id', 'bill_id', 'product_name', 'quantity', 'unit', 'rate', 'amount'],
  salesBills: ['sales_bill_id', 'date', 'employee_name', 'payment_method', 'grand_total', 'created_at'],
  purchaseBills: ['purchase_bill_id', 'date', 'supplier', 'grand_total', 'receipt_url', 'created_at'],
  gallery: ['image_id', 'image_url', 'caption', 'display_order', 'created_at'],
};
const TEXT_COLS = { bills: ['B', 'F'], salesBills: ['B', 'F'], purchaseBills: ['B', 'F'], gallery: ['E'] }; // plain-text date columns

/* ---------- run ONCE from the editor ---------- */
function setupSheets() {
  Object.keys(TAB).forEach(function (k) { ensureTab_(k); });     // creates only the tabs that are missing
  ensureColumns_('sales', ['bill_id', 'unit']);                   // multi-product sales: links each product line to its transaction
  ensureColumns_('purchases', ['bill_id', 'unit']);
  const ss = ss_();
  ss.getSheetByName(TAB.sales).getRange('B:B').setNumberFormat('@');      // dates stay plain text yyyy-mm-dd
  ss.getSheetByName(TAB.purchases).getRange('B:B').setNumberFormat('@');
  const st = ss.getSheetByName(TAB.settings);
  if (st.getLastRow() < 2) st.getRange(2, 1, 2, 2).setValues([['shop_name', 'Apna Chai Dukan'], ['logo_url', '']]);
  Logger.log('Tabs ready (expense bills/items, sales bills, purchase bills, about gallery). Existing tabs were not changed except two new columns (bill_id, unit) added at the end of Sales and Purchases. Now add ADMIN_PASSWORD in Script properties.');
}

/* ---------- helpers ---------- */
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function ok_(d) { return json_({ success: true, data: d }); }
function fail_(e) { return json_({ success: false, error: String((e && e.message) || e), code: (e && e.code) || '' }); }
function ss_() { return SpreadsheetApp.openById(SPREADSHEET_ID); }
function tab_(name) { const s = ss_().getSheetByName(name); if (!s) throw new Error('Tab "' + name + '" not found. Run setupSheets() once.'); return s; }
function num_(v) { const n = Number(String(v == null ? '' : v).replace(/[₹,\s]/g, '')); return isFinite(n) ? n : 0; }
function r2_(n) { return Math.round((n + Number.EPSILON) * 100) / 100; }
function dstr_(v) { return v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd') : String(v || '').trim(); }
function nowStr_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'); }
function prop_(k, d) { const v = PropertiesService.getScriptProperties().getProperty(k); return v == null || v === '' ? d : v; }
function safeText_(v, max) { let s = String(v == null ? '' : v).trim().substring(0, max); if (/^[=+\-@]/.test(s)) s = "'" + s; return s; }
function checkDate_(d) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d || ''));
  if (!m) throw new Error('Date must be YYYY-MM-DD.');
  const o = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (o.getMonth() !== Number(m[2]) - 1) throw new Error('Invalid date.');
  return m[0];
}
function readTab_(key) {
  const v = tab_(TAB[key]).getDataRange().getValues();
  const h = v[0].map(String), out = [];
  for (let i = 1; i < v.length; i++) {
    if (String(v[i][0]).trim() === '') continue;
    const o = { _row: i + 1 };
    h.forEach(function (k, j) { o[k] = v[i][j]; });
    out.push(o);
  }
  return out;
}
// Create a tab (with its header row) if it does not exist yet. Used by setupSheets() and by the writes below, so a missed setup step cannot break saving.
function ensureTab_(key) {
  const ss = ss_();
  let s = ss.getSheetByName(TAB[key]);
  if (!s) {
    s = ss.insertSheet(TAB[key]);
    s.getRange(1, 1, 1, HEAD[key].length).setValues([HEAD[key]]).setFontWeight('bold');
    s.setFrozenRows(1);
    (TEXT_COLS[key] || []).forEach(function (c) { s.getRange(c + ':' + c).setNumberFormat('@'); });
  }
  return s;
}
// Add missing header names at the END of an existing tab (old rows stay untouched).
function ensureColumns_(key, names) {
  const sh = tab_(TAB[key]);
  const head = sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0].map(String);
  names.forEach(function (n) {
    if (head.indexOf(n) < 0) { sh.getRange(1, head.length + 1).setValue(n).setFontWeight('bold'); head.push(n); }
  });
}
// Write rows by HEADER NAME (so column order in the sheet can never be mixed up).
function appendObjects_(key, objs) {
  const sh = tab_(TAB[key]);
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  const rows = objs.map(function (o) { return head.map(function (h) { return o[h] === undefined ? '' : o[h]; }); });
  sh.getRange(sh.getLastRow() + 1, 1, rows.length, head.length).setValues(rows);
}
function maxNum_(rows, col) { let m = 0; rows.forEach(function (r) { const n = Number(String(r[col]).replace(/\D/g, '')); if (n > m) m = n; }); return m; }
function appendRow_(key, arr) { const sh = tab_(TAB[key]); const r = sh.getLastRow() + 1; sh.getRange(r, 1, 1, arr.length).setValues([arr]); return r; }
function nextId_(prefix, rows, col) {
  let max = 0;
  rows.forEach(function (r) { const n = Number(String(r[col]).replace(/\D/g, '')); if (n > max) max = n; });
  return prefix + padId_(max + 1);
}
function padId_(n) { const s = String(n); return s.length >= 4 ? s : ('0000' + s).slice(-4); }
function withLock_(fn) { const l = LockService.getScriptLock(); l.waitLock(25000); try { return fn(); } finally { l.releaseLock(); } }
function setInv_(row, id, name, qty, avg, basis) {
  const vals = [id, name, qty, avg, r2_(qty * avg), basis, nowStr_()];
  if (row) tab_(TAB.inventory).getRange(row, 1, 1, 7).setValues([vals]); else appendRow_('inventory', vals);
}

/* ---------- output mappers (camelCase for the website) ---------- */
function prodOut_(o) {
  return { id: String(o.product_id), name: String(o.product_name), category: String(o.category || ''), purchasePrice: num_(o.purchase_price),
    sellingPrice: num_(o.selling_price), unit: String(o.unit || 'Piece'), stock: num_(o.available_stock), minStock: num_(o.minimum_stock),
    image: String(o.image_url || ''), status: String(o.status || 'Available'), description: String(o.description || ''),
    trackStock: String(o.track_stock).toLowerCase() !== 'no' };
}
function saleOut_(o) {
  return { id: String(o.sale_id), date: dstr_(o.sale_date), productId: String(o.product_id), productName: String(o.product_name), quantity: num_(o.quantity),
    unitPrice: num_(o.unit_price), total: num_(o.total_amount), payment: String(o.payment_method), employee: String(o.employee_name || ''),
    priceOverride: String(o.price_override) === 'Yes', cogsUnit: num_(o.cogs_unit_cost), cogs: num_(o.cogs_total), costBasis: String(o.cost_basis),
    stockOverride: String(o.stock_override) === 'Yes', billId: String(o.bill_id || ''), unit: String(o.unit || '') };
}
function purchaseOut_(o) {
  return { id: String(o.purchase_id), date: dstr_(o.purchase_date), productId: String(o.product_id), productName: String(o.product_name),
    quantity: num_(o.quantity), unitPrice: num_(o.unit_purchase_price), total: num_(o.total_cost), supplier: String(o.supplier || ''), receipt: String(o.receipt || ''),
    billId: String(o.bill_id || ''), unit: String(o.unit || '') };
}
function invOut_(o) {
  return { productId: String(o.product_id), productName: String(o.product_name), qty: num_(o.quantity_on_hand), avgCost: num_(o.avg_cost),
    value: num_(o.stock_value), basis: String(o.cost_basis) };
}

/* ---------- authentication (server side only) ---------- */
function hash_(s) { return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s))); }
function sessionMinutes_() { return Math.min(360, Math.max(5, Number(prop_('ADMIN_SESSION_MINUTES', '30')) || 30)); }
function authErr_() { const e = new Error('Login required or session expired.'); e.code = 'AUTH'; return e; }

function login_(password) {
  const cache = CacheService.getScriptCache();
  const fails = Number(cache.get('login_fails') || 0);
  if (fails >= 5) throw new Error('Too many wrong attempts. Please wait 15 minutes and try again.');
  const real = prop_('ADMIN_PASSWORD', '');
  if (!real) throw new Error('Admin password is not configured on the server yet.');
  if (hash_(password || '') !== hash_(real)) {
    cache.put('login_fails', String(fails + 1), 900);
    Utilities.sleep(700);
    throw new Error('Incorrect password. Please try again.');
  }
  cache.remove('login_fails');
  const token = Utilities.getUuid() + Utilities.getUuid().replace(/-/g, '');
  const mins = sessionMinutes_();
  cache.put('sess_' + hash_(token), '1', mins * 60); // only a hash of the token is stored
  return { token: token, sessionMinutes: mins };
}
function requireAdmin_(token) {
  if (!token) throw authErr_();
  const cache = CacheService.getScriptCache(), k = 'sess_' + hash_(token);
  if (!cache.get(k)) throw authErr_();
  cache.put(k, '1', sessionMinutes_() * 60); // sliding inactivity timeout
}

/* ---------- web app entry points ---------- */
/* JSONP is used ONLY for the public menu (getPublicProducts), so browsers on any site (e.g. localhost) can read it
   without CORS problems. The callback name must look like acdJsonp_abc123 – anything else is refused. */
function jsonp_(callback, obj) {
  const body = JSON.stringify(obj).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  return ContentService.createTextOutput(callback + '(' + body + ');').setMimeType(ContentService.MimeType.JAVASCRIPT);
}
function validCallback_(cb) { return typeof cb === 'string' && /^acdJsonp_[A-Za-z0-9_]{1,40}$/.test(cb); }

function doGet(e) {
  const p = (e && e.parameter) || {};
  const a = p.action || 'getPublicProducts';
  const cb = p.callback;
  try {
    if (a === 'getPublicProducts') {
      if (cb !== undefined && !validCallback_(cb)) return json_({ success: false, error: 'Invalid callback name.' });
      const result = { success: true, data: getPublicProducts() };
      return cb !== undefined ? jsonp_(cb, result) : json_(result);
    }
    // Every other action: never JSONP, never public. (Admin actions are POST-only and need a session token.)
    return json_({ success: false, error: 'Login required.', code: 'AUTH' });
  } catch (err) {
    if (a === 'getPublicProducts' && validCallback_(cb)) return jsonp_(cb, { success: false, error: 'Could not load the menu.' }); // no internal details
    return fail_(err);
  }
}

function doPost(e) {
  try {
    const b = JSON.parse(e.postData.contents), a = String(b.action || '');
    if (a === 'login') return ok_(login_(b.password));
    requireAdmin_(b.token);
    if (a === 'logout') { CacheService.getScriptCache().remove('sess_' + hash_(b.token)); return ok_(true); }
    const reads = { adminData: adminData, getExpenses: getExpenses, getEmployees: getEmployees, lowStockAlerts: lowStockAlerts };
    if (reads[a]) return ok_(reads[a]());
    if (a === 'profitSummary') return ok_(profitSummary(b.from, b.to));
    const writes = { addExpense: addExpense, saveProduct: saveProduct, deleteProduct: deleteProduct, addSale: addSale, addPurchase: addPurchase, saveSettings: saveSettings, saveTeam: saveTeam,
      saveGalleryImage: saveGalleryImage, deleteGalleryImage: deleteGalleryImage, reorderGallery: reorderGallery };
    if (writes[a]) return ok_(withLock_(function () { return writes[a](b); }));
    throw new Error('Unknown action.');
  } catch (err) { return fail_(err); }
}

/* ---------- public ---------- */
function settingsMap_() { const m = {}; readTab_('settings').forEach(function (r) { m[r.key] = String(r.value || ''); }); return m; }
function getPublicProducts() {
  const set = settingsMap_();
  const products = readTab_('products').map(prodOut_).map(function (p) {
    return { id: p.id, name: p.name, category: p.category, description: p.description, image: p.image, price: p.sellingPrice, unit: p.unit,
      available: p.status === 'Available' && (!p.trackStock || p.stock > 0) }; // NO purchase price, NO stock numbers
  });
  return { shop: { name: set.shop_name || 'Apna Chai Dukan', logo: set.logo_url || '' }, products: products, team: teamOut_(set.team_profiles), gallery: galleryOut_() };
}

/* ---------- admin reads ---------- */
function adminData() {
  return { products: readTab_('products').map(prodOut_), sales: readTab_('sales').map(saleOut_),
    purchases: readTab_('purchases').map(purchaseOut_), inventory: readTab_('inventory').map(invOut_) };
}
function lowStockAlerts() {
  return readTab_('products').map(prodOut_).filter(function (p) { return p.trackStock && p.stock < p.minStock; });
}
/* All expense records as BILLS:
   - old single-row expenses from the existing expense tab (each is a bill with one item), and
   - new multi-product bills from "Expense Bills" + "Expense Items".
   `total` (also sent as `price`) is counted once per bill. Old records are never changed or hidden. */
function getExpenses() {
  const out = legacyExpenses_().map(function (r) {
    const rate = r.quantity > 0 ? r.price / r.quantity : r.price;
    return { billId: '', rowNumber: r.rowNumber, date: r.date, employee: r.employee, product: r.product, quantity: r.quantity, price: r.price, total: r.price,
      receipt: r.receipt, createdAt: '', items: [{ product: r.product, quantity: r.quantity, unit: '', rate: rate, amount: r.price }] };
  });
  const ss = ss_();
  if (!ss.getSheetByName(TAB.bills) || !ss.getSheetByName(TAB.items)) return out; // run setupSheets() once to create them
  const byBill = {};
  readTab_('items').forEach(function (i) {
    const k = String(i.bill_id);
    (byBill[k] = byBill[k] || []).push({ product: String(i.product_name), quantity: num_(i.quantity), unit: String(i.unit || ''), rate: num_(i.rate), amount: num_(i.amount) });
  });
  readTab_('bills').forEach(function (b) {
    const items = byBill[String(b.bill_id)] || [], total = num_(b.grand_total);
    out.push({ billId: String(b.bill_id), rowNumber: 0, date: dstr_(b.date), employee: String(b.employee_name || ''),
      product: items.map(function (x) { return x.product; }).join(', '), quantity: items.length === 1 ? items[0].quantity : items.length,
      price: total, total: total, receipt: String(b.receipt_url || ''),
      createdAt: b.created_at instanceof Date ? Utilities.formatDate(b.created_at, TZ, 'yyyy-MM-dd HH:mm') : String(b.created_at || ''), items: items });
  });
  return out;
}
function legacyExpenses_() {
  const tz = Session.getScriptTimeZone();
  const values = tabByName_(SHEET_NAME).getDataRange().getValues(), out = [];
  for (let i = 1; i < values.length; i++) {
    const r = values[i];
    if (!r[0] && !r[2]) continue;
    out.push({ rowNumber: i + 1, date: r[0] instanceof Date ? Utilities.formatDate(r[0], tz, 'yyyy-MM-dd') : String(r[0]).trim(),
      employee: String(r[1]).trim(), product: String(r[2]).trim(), quantity: Number(String(r[3]).replace(/[^\d.\-]/g, '')) || 0,
      price: num_(r[4]), receipt: String(r[5] || '').trim() });
  }
  return out;
}
function tabByName_(n) { const s = ss_().getSheetByName(n); if (!s) throw new Error('Sheet tab "' + n + '" not found.'); return s; }
function getEmployees() {
  try {
    const rule = tabByName_(SHEET_NAME).getRange('B2').getDataValidation();
    if (rule) {
      const c = rule.getCriteriaType(), args = rule.getCriteriaValues();
      if (c === SpreadsheetApp.DataValidationCriteria.VALUE_IN_LIST) return args[0];
      if (c === SpreadsheetApp.DataValidationCriteria.VALUE_IN_RANGE) return args[0].getValues().map(function (x) { return String(x[0]).trim(); }).filter(String);
    }
  } catch (err) { /* fall through */ }
  return FALLBACK_EMPLOYEES;
}

/* Profit = sales revenue - COGS (weighted-average cost recorded at sale time) - operating expenses (expense tab). */
function profitSummary(from, to) {
  const inR = function (d) { return (!from || d >= from) && (!to || d <= to); };
  const s = readTab_('sales').map(saleOut_).filter(function (x) { return inR(x.date); });
  const opex = getExpenses().filter(function (x) { return inR(x.date); }).reduce(function (t, x) { return t + x.total; }, 0); // one total per bill
  const revenue = s.reduce(function (t, x) { return t + x.total; }, 0), cogs = s.reduce(function (t, x) { return t + x.cogs; }, 0);
  return { revenue: r2_(revenue), cogs: r2_(cogs), gross: r2_(revenue - cogs), opex: r2_(opex), net: r2_(revenue - cogs - opex),
    units: s.reduce(function (t, x) { return t + x.quantity; }, 0),
    estimated: s.some(function (x) { return x.costBasis === 'opening' || x.costBasis === 'none'; }) };
}

/* ---------- file uploads ---------- */
function saveFile_(file, folderId, name, makePublic, imagesOnly) {
  const ext = ALLOWED_TYPES[file.mimeType];
  if (!ext || (imagesOnly && ext === 'pdf')) throw new Error(imagesOnly ? 'Image must be JPG or PNG.' : 'File must be JPG, PNG or PDF.');
  const bytes = Utilities.base64Decode(String(file.data));
  if (bytes.length > MAX_FILE_BYTES) throw new Error('File is larger than 5 MB.');
  if (!magicOk_(bytes, ext)) throw new Error('File content does not match its type.');
  const f = DriveApp.getFolderById(folderId).createFile(Utilities.newBlob(bytes, file.mimeType, name + '.' + ext));
  if (makePublic) f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  else if (RECEIPT_SHARING === 'ANYONE_WITH_LINK') f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return f;
}
function clean_(s) { return String(s).replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').substring(0, 30) || 'x'; }
function uploadReceipt(file, dateStr, who, what) { return saveFile_(file, DRIVE_FOLDER_ID, dateStr + '_' + clean_(who) + '_' + clean_(what), false, false).getUrl(); }
function magicOk_(b, ext) {
  const u = function (i) { return (b[i] + 256) % 256; };
  if (ext === 'jpg') return u(0) === 0xFF && u(1) === 0xD8;
  if (ext === 'png') return u(0) === 0x89 && u(1) === 0x50 && u(2) === 0x4E && u(3) === 0x47;
  if (ext === 'pdf') return u(0) === 0x25 && u(1) === 0x50 && u(2) === 0x44 && u(3) === 0x46;
  return false;
}

/* ---------- expenses (existing feature, now admin-only) ---------- */
/* One bill with many products = 1 row in "Expense Bills" + 1 row per product in "Expense Items", linked by bill_id.
   Every amount and the grand total are recalculated here (quantity x rate); numbers from the browser are not trusted. */
function addExpense(p) {
  if (!p || typeof p !== 'object') throw new Error('Empty request.');
  if (!Array.isArray(p.items)) return addLegacyExpense_(p); // old single-product format still accepted
  const date = checkDate_(p.date), employee = safeText_(p.employee, 60);
  if (!employee) throw new Error('Employee name is required.');
  if (!p.items.length) throw new Error('Add at least one product.');
  if (p.items.length > MAX_BILL_ITEMS) throw new Error('A bill can have at most ' + MAX_BILL_ITEMS + ' products.');
  const items = p.items.map(function (it, i) {
    const n = i + 1, product = safeText_(it && it.product, 100), unit = String((it && it.unit) || ''), qty = Number(it && it.quantity), rate = Number(it && it.rate);
    if (!product) throw new Error('Product ' + n + ': name is required.');
    if (EXPENSE_UNITS.indexOf(unit) < 0) throw new Error('Product ' + n + ': unit must be one of ' + EXPENSE_UNITS.join(', ') + '.');
    if (!isFinite(qty) || qty <= 0 || qty > 1000000) throw new Error('Product ' + n + ': quantity must be above 0.');
    if (!isFinite(rate) || rate < 0 || rate > 10000000) throw new Error('Product ' + n + ': rate cannot be negative.');
    return { product: product, unit: unit, qty: qty, rate: rate, amount: r2_(qty * rate) };
  });
  const grand = r2_(items.reduce(function (t, x) { return t + x.amount; }, 0));

  const cache = CacheService.getScriptCache(), dup = 'req_' + safeText_(p.clientId, 80);
  if (p.clientId && cache.get(dup)) return { duplicate: true, billId: cache.get(dup), grandTotal: grand };

  const bills = readTab_('bills'), itemRows = readTab_('items');
  const billId = nextId_('B', bills, 'bill_id');
  let maxItem = 0;
  itemRows.forEach(function (r) { const n = Number(String(r.item_id).replace(/\D/g, '')); if (n > maxItem) maxItem = n; });
  let receiptUrl = '';
  if (p.receipt && p.receipt.data) receiptUrl = uploadReceipt(p.receipt, date, employee, billId);

  const rowsOut = items.map(function (x, i) { return ['I' + padId_(maxItem + i + 1), billId, x.product, x.qty, x.unit, x.rate, x.amount]; });
  const sh = tab_(TAB.items);
  sh.getRange(sh.getLastRow() + 1, 1, rowsOut.length, 7).setValues(rowsOut);       // items first ...
  appendRow_('bills', [billId, date, employee, grand, receiptUrl, nowStr_()]);      // ... the bill row last = the "commit"
  if (p.clientId) cache.put(dup, billId, 600);
  return { billId: billId, grandTotal: grand, itemCount: items.length, receipt: receiptUrl };
}

function addLegacyExpense_(p) {
  const date = checkDate_(p.date);
  const employee = safeText_(p.employee, 60), product = safeText_(p.product, 100);
  const qty = Number(p.quantity), price = Number(p.price);
  if (!employee) throw new Error('Employee name is required.');
  if (!product) throw new Error('Product name is required.');
  if (!isFinite(qty) || qty <= 0) throw new Error('Liter/Kg must be a number above 0.');
  if (!isFinite(price) || price < 0) throw new Error('Price cannot be negative.');
  const cache = CacheService.getScriptCache(), dup = 'req_' + safeText_(p.clientId, 80);
  if (p.clientId && cache.get(dup)) return { duplicate: true };
  let url = '';
  if (p.receipt && p.receipt.data) url = uploadReceipt(p.receipt, date, employee, product);
  const sh = tabByName_(SHEET_NAME), row = sh.getLastRow() + 1, m = date.split('-');
  sh.getRange(row, 1, 1, 6).setValues([[new Date(Number(m[0]), Number(m[1]) - 1, Number(m[2])), employee, product, qty, price, url]]);
  sh.getRange(row, 1).setNumberFormat('yyyy-mm-dd');
  if (p.clientId) cache.put(dup, '1', 600);
  return { rowNumber: row, receipt: url };
}

/* ---------- products ---------- */
function saveProduct(p) {
  const name = safeText_(p.name, 80), category = safeText_(p.category || 'General', 40), unit = String(p.unit), status = String(p.status);
  if (!name) throw new Error('Product name is required.');
  if (UNITS.indexOf(unit) < 0) throw new Error('Unit must be one of: ' + UNITS.join(', '));
  if (['Available', 'Unavailable'].indexOf(status) < 0) throw new Error('Status must be Available or Unavailable.');
  const pp = Number(p.purchasePrice), sp = Number(p.sellingPrice), stock = Number(p.stock), min = Number(p.minStock);
  [pp, sp, stock, min].forEach(function (n) { if (!isFinite(n) || n < 0) throw new Error('Prices and stock must be numbers of 0 or more.'); });
  const track = p.trackStock === false ? 'No' : 'Yes', desc = safeText_(p.description, 200);
  let image = String(p.image || '').trim();
  if (image && !/^https:\/\//.test(image)) throw new Error('Image link must start with https://');
  const rows = readTab_('products');
  if (rows.some(function (r) { return String(r.product_id) !== String(p.id || '') && String(r.product_name).toLowerCase() === name.toLowerCase(); })) throw new Error('A product with this name already exists.');
  if (p.imageFile && p.imageFile.data) image = 'https://drive.google.com/thumbnail?id=' + saveFile_(p.imageFile, PRODUCT_IMAGE_FOLDER_ID, 'product_' + clean_(name) + '_' + Date.now(), true, true).getId() + '&sz=w800';
  const inv = readTab_('inventory');
  if (p.id) {
    const row = rows.filter(function (r) { return String(r.product_id) === String(p.id); })[0];
    if (!row) throw new Error('Product not found.');
    tab_(TAB.products).getRange(row._row, 1, 1, 12).setValues([[row.product_id, name, category, pp, sp, unit, stock, min, image, status, desc, track]]);
    const iv = inv.filter(function (r) { return String(r.product_id) === String(p.id); })[0];
    const basis = iv ? String(iv.cost_basis) : 'opening';
    setInv_(iv ? iv._row : null, p.id, name, stock, basis === 'opening' || !iv ? pp : num_(iv.avg_cost), basis); // stock edit = manual adjustment
    return { id: p.id };
  }
  const id = nextId_('P', rows, 'product_id');
  appendRow_('products', [id, name, category, pp, sp, unit, stock, min, image, status, desc, track]);
  setInv_(null, id, name, stock, pp, 'opening');
  return { id: id };
}
function deleteProduct(p) {
  const row = readTab_('products').filter(function (r) { return String(r.product_id) === String(p.id); })[0];
  if (!row) throw new Error('Product not found.');
  const iv = readTab_('inventory').filter(function (r) { return String(r.product_id) === String(p.id); })[0];
  if (iv) tab_(TAB.inventory).deleteRow(iv._row);
  tab_(TAB.products).deleteRow(row._row); // past sales/purchases keep the product name
  return { deleted: p.id };
}

/* ---------- sales (one transaction = many product lines) ---------- */
// Every product line is a row in "Sales" (the item table; bill_id links it to its transaction) and the transaction
// itself (with its grand total) is one row in "Sales Bills". Stock, weighted-average cost and profit rules are applied
// per product line exactly as before. A single-product request (old format) is saved as a transaction of one line.
function addSale(p) {
  const items = Array.isArray(p.items) ? p.items : [{ productId: p.productId, quantity: p.quantity, unitPrice: p.unitPrice }];
  const date = checkDate_(p.date), pay = String(p.payment || 'Cash');
  if (PAYMENTS.indexOf(pay) < 0) throw new Error('Payment method must be Cash, UPI or Other.');
  if (!items.length) throw new Error('Add at least one product.');
  if (items.length > MAX_BILL_ITEMS) throw new Error('A sale can have at most ' + MAX_BILL_ITEMS + ' products.');
  const cache = CacheService.getScriptCache(), dup = 'req_' + safeText_(p.clientId, 80);
  if (p.clientId && cache.get(dup)) return { duplicate: true, billId: cache.get(dup) };
  ensureTab_('salesBills'); ensureColumns_('sales', ['bill_id', 'unit']);

  const products = readTab_('products'), invRows = readTab_('inventory'), work = {};
  const lines = items.map(function (it, i) {          // validate EVERY line before anything is written
    const n = i + 1, qty = Number(it && it.quantity);
    const prow = products.filter(function (r) { return String(r.product_id) === String(it && it.productId); })[0];
    if (!prow) throw new Error('Product ' + n + ': not found.');
    if (!isFinite(qty) || qty <= 0 || qty > 1000000) throw new Error('Product ' + n + ': quantity must be above 0.');
    const product = prodOut_(prow);
    let price = product.sellingPrice, override = false;
    if (it.unitPrice !== undefined && it.unitPrice !== null && it.unitPrice !== '') {
      const up = Number(it.unitPrice);
      if (!isFinite(up) || up < 0) throw new Error('Product ' + n + ': price cannot be negative.');
      if (Math.abs(up - price) > 0.001) { price = up; override = true; }
    }
    let cogsUnit = 0, basis = 'untracked', stockOverride = false;
    if (product.trackStock) {
      let w = work[product.id];                        // the same product on two lines shares one running stock figure
      if (!w) {
        const iv = invRows.filter(function (r) { return String(r.product_id) === product.id; })[0];
        if (!iv) throw new Error('Product ' + n + ': inventory record missing.');
        w = work[product.id] = { prow: prow, iv: iv, on: num_(iv.quantity_on_hand), avg: num_(iv.avg_cost), basis: String(iv.cost_basis) };
      }
      if (qty > w.on) {
        if (!p.allowNegativeStock) { const e = new Error('Only ' + w.on + ' ' + product.unit + ' of ' + product.name + ' in stock. Admin approval is needed to sell more.'); e.code = 'STOCK'; throw e; }
        stockOverride = true;
      }
      cogsUnit = w.avg; basis = w.basis === 'purchases' ? 'purchase' : (cogsUnit > 0 ? 'opening' : 'none');
      w.on = r2_(w.on - qty);
    }
    return { product: product, qty: qty, price: price, override: override, cogsUnit: cogsUnit, basis: basis, stockOverride: stockOverride };
  });

  const emp = safeText_(p.employee, 60);
  const billId = nextId_('SB', readTab_('salesBills'), 'sales_bill_id'), maxLine = maxNum_(readTab_('sales'), 'sale_id');
  const objs = lines.map(function (l, i) {
    return { sale_id: 'S' + padId_(maxLine + i + 1), sale_date: date, product_id: l.product.id, product_name: l.product.name, quantity: l.qty, unit_price: l.price,
      total_amount: r2_(l.qty * l.price), payment_method: pay, employee_name: emp, price_override: l.override ? 'Yes' : 'No', cogs_unit_cost: l.cogsUnit,
      cogs_total: r2_(l.qty * l.cogsUnit), cost_basis: l.basis, stock_override: l.stockOverride ? 'Yes' : 'No', bill_id: billId, unit: l.product.unit };
  });
  const grand = r2_(objs.reduce(function (t, o) { return t + o.total_amount; }, 0));
  appendObjects_('sales', objs);                                                   // product lines first ...
  appendObjects_('salesBills', [{ sales_bill_id: billId, date: date, employee_name: emp, payment_method: pay, grand_total: grand, created_at: nowStr_() }]);
  Object.keys(work).forEach(function (id) {                                         // ... then stock, once per product
    const w = work[id];
    setInv_(w.iv._row, w.iv.product_id, w.iv.product_name, w.on, w.avg, w.basis);
    tab_(TAB.products).getRange(w.prow._row, 7).setValue(w.on);
  });
  if (p.clientId) cache.put(dup, billId, 600);
  return { id: billId, billId: billId, total: grand, grandTotal: grand, itemCount: objs.length };
}

/* ---------- purchases (one bill = many product lines, weighted average cost) ---------- */
function addPurchase(p) {
  const items = Array.isArray(p.items) ? p.items : [{ productId: p.productId, quantity: p.quantity, unitPrice: p.unitPrice }];
  const date = checkDate_(p.date);
  if (!items.length) throw new Error('Add at least one product.');
  if (items.length > MAX_BILL_ITEMS) throw new Error('A purchase can have at most ' + MAX_BILL_ITEMS + ' products.');
  const cache = CacheService.getScriptCache(), dup = 'req_' + safeText_(p.clientId, 80);
  if (p.clientId && cache.get(dup)) return { duplicate: true, billId: cache.get(dup) };
  ensureTab_('purchaseBills'); ensureColumns_('purchases', ['bill_id', 'unit']);

  const products = readTab_('products'), invRows = readTab_('inventory'), work = {};
  const lines = items.map(function (it, i) {          // validate every line, then work out the new average cost per product
    const n = i + 1, qty = Number(it && it.quantity), price = Number(it && it.unitPrice);
    const prow = products.filter(function (r) { return String(r.product_id) === String(it && it.productId); })[0];
    if (!prow) throw new Error('Product ' + n + ': not found.');
    if (!isFinite(qty) || qty <= 0 || qty > 1000000) throw new Error('Product ' + n + ': quantity must be above 0.');
    if (!isFinite(price) || price < 0 || price > 10000000) throw new Error('Product ' + n + ': purchase price cannot be negative.');
    const product = prodOut_(prow);
    let w = work[product.id];
    if (!w) {
      const iv = invRows.filter(function (r) { return String(r.product_id) === product.id; })[0] || null;
      w = work[product.id] = { prow: prow, product: product, iv: iv, on: iv ? num_(iv.quantity_on_hand) : 0, avg: iv ? num_(iv.avg_cost) : 0, last: price };
    }
    const onPos = Math.max(w.on, 0);
    w.avg = (onPos * w.avg + qty * price) / (onPos + qty);   // weighted average cost
    w.on = r2_(w.on + qty); w.last = price;
    return { product: product, qty: qty, price: price };
  });

  const supplier = safeText_(p.supplier, 80);
  const billId = nextId_('PB', readTab_('purchaseBills'), 'purchase_bill_id'), maxLine = maxNum_(readTab_('purchases'), 'purchase_id');
  let receipt = '';
  if (p.receipt && p.receipt.data) receipt = uploadReceipt(p.receipt, date, supplier || 'purchase', billId);
  const objs = lines.map(function (l, i) {
    return { purchase_id: 'PU' + padId_(maxLine + i + 1), purchase_date: date, product_id: l.product.id, product_name: l.product.name, quantity: l.qty,
      unit_purchase_price: l.price, total_cost: r2_(l.qty * l.price), supplier: supplier, receipt: receipt, bill_id: billId, unit: l.product.unit };
  });
  const grand = r2_(objs.reduce(function (t, o) { return t + o.total_cost; }, 0));
  appendObjects_('purchases', objs);
  appendObjects_('purchaseBills', [{ purchase_bill_id: billId, date: date, supplier: supplier, grand_total: grand, receipt_url: receipt, created_at: nowStr_() }]);
  Object.keys(work).forEach(function (id) {
    const w = work[id], sh = tab_(TAB.products);
    setInv_(w.iv ? w.iv._row : null, w.product.id, w.product.name, w.on, w.avg, 'purchases');
    sh.getRange(w.prow._row, 4).setValue(w.last);   // last purchase price
    sh.getRange(w.prow._row, 7).setValue(w.on);     // available stock
  });
  if (p.clientId) cache.put(dup, billId, 600);
  return { id: billId, billId: billId, grandTotal: grand, itemCount: objs.length, receipt: receipt };
}

/* ---------- site settings ---------- */
function saveSettings(p) {
  const name = safeText_(p.shopName, 60), logo = String(p.logoUrl || '').trim();
  if (!name) throw new Error('Shop name is required.');
  if (logo && !/^(https:\/\/|\.\/|logo\.svg$)/.test(logo)) throw new Error('Logo must be an https:// link (or leave empty for the default logo).');
  setSetting_('shop_name', name);
  setSetting_('logo_url', logo);
  return { ok: true };
}
function setSetting_(key, value) { // update (or add) one row of the "Admin Settings" tab
  const sh = tab_(TAB.settings), r = readTab_('settings').filter(function (x) { return x.key === key; })[0];
  if (r) sh.getRange(r._row, 2).setValue(value); else appendRow_('settings', [key, value]);
}

/* ---------- team profiles (public About Us page; only an admin can change them) ---------- */
const TEAM_KEYS = ['founder', 'cofounder', 'ceo'];
function txt_(v, max) { return String(v == null ? '' : v).trim().substring(0, max); }
function teamOut_(raw) { // what visitors may see: name, title, description, photo link only
  let o = {};
  try { o = JSON.parse(raw || '{}') || {}; } catch (e) { o = {}; }
  const out = {};
  TEAM_KEYS.forEach(function (k) {
    const m = o[k] || {};
    out[k] = { name: txt_(m.name, 80), title: txt_(m.title, 60), description: txt_(m.description, 300), photo: /^https:\/\//.test(String(m.photo || '')) ? String(m.photo).substring(0, 500) : '' };
  });
  return out;
}
function saveTeam(p) {
  if (!p || !p.team || typeof p.team !== 'object') throw new Error('Team details are missing.');
  const files = p.photoFiles || {}, out = {};
  TEAM_KEYS.forEach(function (k) {
    const m = p.team[k] || {};
    let photo = String(m.photo || '').trim();
    if (photo && !/^https:\/\//.test(photo)) throw new Error('Photo link must start with https://');
    if (files[k] && files[k].data) { // uploaded photos go to the (public) product-photo folder, like menu images
      photo = 'https://drive.google.com/thumbnail?id=' + saveFile_(files[k], PRODUCT_IMAGE_FOLDER_ID, 'team_' + k + '_' + Date.now(), true, true).getId() + '&sz=w600';
    }
    if (photo.length > 500) throw new Error('Photo link is too long.');
    out[k] = { name: txt_(m.name, 80), title: txt_(m.title, 60), description: txt_(m.description, 300), photo: photo };
  });
  setSetting_('team_profiles', JSON.stringify(out));
  return { team: out };
}

/* ---------- About page photo gallery (public to read, admin to change) ---------- */
function galleryOut_() { // safe even before the "About Gallery" tab exists
  if (!ss_().getSheetByName(TAB.gallery)) return [];
  return readTab_('gallery')
    .map(function (r) { return { id: String(r.image_id), url: String(r.image_url || ''), caption: String(r.caption || ''), order: num_(r.display_order) }; })
    .filter(function (g) { return /^https:\/\//.test(g.url); })
    .sort(function (a, b) { return a.order - b.order; })
    .map(function (g) { return { id: g.id, url: g.url, caption: g.caption }; });
}
function saveGalleryImage(p) { // add a new image (file + caption) or update caption / replace the picture of an existing one
  ensureTab_('gallery');
  const caption = txt_(p.caption, 120);
  if (!caption) throw new Error('Please enter a caption.');
  const rows = readTab_('gallery');
  let url = '';
  if (p.imageFile && p.imageFile.data) url = 'https://drive.google.com/thumbnail?id=' + saveFile_(p.imageFile, PRODUCT_IMAGE_FOLDER_ID, 'gallery_' + Date.now(), true, true).getId() + '&sz=w1200';
  if (p.id) {
    const row = rows.filter(function (r) { return String(r.image_id) === String(p.id); })[0];
    if (!row) throw new Error('Image not found.');
    tab_(TAB.gallery).getRange(row._row, 2, 1, 2).setValues([[url || String(row.image_url), caption]]);
    return { id: p.id };
  }
  if (!url) throw new Error('Please choose an image to upload.');
  if (rows.length >= MAX_GALLERY) throw new Error('The gallery can hold at most ' + MAX_GALLERY + ' images.');
  const id = nextId_('G', rows, 'image_id');
  const order = rows.reduce(function (m, r) { return Math.max(m, num_(r.display_order)); }, 0) + 1;
  appendObjects_('gallery', [{ image_id: id, image_url: url, caption: caption, display_order: order, created_at: nowStr_() }]);
  return { id: id };
}
function deleteGalleryImage(p) { // removes the gallery row; the picture file stays in your Drive folder
  const row = readTab_('gallery').filter(function (r) { return String(r.image_id) === String(p.id); })[0];
  if (!row) throw new Error('Image not found.');
  tab_(TAB.gallery).deleteRow(row._row);
  return { deleted: p.id };
}
function reorderGallery(p) { // p.order = image ids in the new order
  if (!Array.isArray(p.order)) throw new Error('Order is missing.');
  const rows = readTab_('gallery'), sh = tab_(TAB.gallery);
  p.order.forEach(function (id, i) {
    const r = rows.filter(function (x) { return String(x.image_id) === String(id); })[0];
    if (r) sh.getRange(r._row, 4).setValue(i + 1);
  });
  return { ok: true };
}