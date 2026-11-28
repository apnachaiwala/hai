// DUMMY shop data (products, purchases, sales) – demo mode only, never mixed with live Google Sheets data.
// Sales and purchases are generated with the SAME rules as the real backend, so the demo numbers are consistent.
import { addDays, toISO, parseISO, todayISO } from '../utils/dateHelpers';
import { applyPurchase, applySale } from '../utils/shopLogic';

const ph = (emoji, bg) => `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='400' height='300'><rect width='400' height='300' fill='${bg}'/><text x='200' y='185' font-size='110' text-anchor='middle'>${emoji}</text></svg>`)}`;
const mk = (id, name, cat, pp, sp, unit, stock, min, emoji, bg, desc, track) => ({
  id, name, category: cat, purchasePrice: pp, sellingPrice: sp, unit, stock, minStock: min, image: ph(emoji, bg), status: 'Available', description: desc, trackStock: track,
});

const base = [
  mk('P0001', 'Regular Chai', 'Tea', 0, 10, 'Cup', 0, 0, '☕', '#F6EBCF', 'Classic milk tea.', false),
  mk('P0002', 'Masala Chai', 'Tea', 0, 15, 'Cup', 0, 0, '🍵', '#E9D8B4', 'Tea with fresh spices.', false),
  mk('P0003', 'Special Chai', 'Tea', 0, 20, 'Cup', 0, 0, '🫖', '#F3D9B1', 'Extra creamy, extra strong.', false),
  mk('P0004', 'Coffee', 'Coffee', 8, 20, 'Cup', 40, 10, '☕', '#D7C4B7', 'Hot milk coffee.', true),
  mk('P0005', 'Biscuit', 'Snacks', 7, 10, 'Packet', 0, 20, '🍪', '#F1E0C5', 'Tea-time biscuits.', true),
  mk('P0006', 'Water Bottle', 'Drinks', 14, 20, 'Piece', 0, 12, '💧', '#DCEBDD', 'Packaged drinking water.', true),
  mk('P0007', 'Cold Drink', 'Drinks', 32, 40, 'Piece', 0, 10, '🥤', '#F8D9C0', 'Chilled soft drink.', true),
];

function build() {
  let st = {
    products: base, sales: [], purchases: [],
    inventory: base.map((p) => ({ productId: p.id, productName: p.name, qty: p.stock, avgCost: p.purchasePrice, value: p.stock * p.purchasePrice, basis: 'opening' })),
  };
  const today = parseISO(todayISO());
  const emps = ['Mohan', 'Dharam', 'Aadarsh'];
  const buys = { P0005: [60, 7], P0006: [40, 14], P0007: [30, 32] };
  for (let d = 59; d >= 0; d--) {
    const date = toISO(addDays(today, -d));
    if (d % 10 === 0) {
      Object.entries(buys).forEach(([id, [q, pr]]) => {
        if (d === 0 && id === 'P0007') return; // leaves Cold Drink low on stock for the alert demo
        st = applyPurchase(st, { date, productId: id, quantity: q, unitPrice: pr + (d % 20 === 0 ? 1 : 0), supplier: 'Local wholesaler' });
      });
    }
    if (d === 25) st = applyPurchase(st, { date, productId: 'P0004', quantity: 60, unitPrice: 9, supplier: 'Local wholesaler' });
    base.forEach((p, i) => {
      const q = (((d * 7 + i * 3) % 5) + 2) * (p.trackStock ? 1 : 4);
      try { st = applySale(st, { date, productId: p.id, quantity: q, payment: ['Cash', 'UPI', 'Cash'][(d + i) % 3], employee: emps[(d + i) % 3] }, false); } catch { /* not enough stock that day */ }
    });
  }
  return st;
}
export const initialShopState = build();
