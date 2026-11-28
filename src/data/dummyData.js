// DUMMY DATA – for UI testing only. Never merged with live Google Sheets data.
// Dates are generated relative to today so filters always have something to show.
import { addDays, toISO, parseISO, todayISO } from '../utils/dateHelpers';

const items = [['Milk', 10, 620], ['Tea Powder', 2, 560], ['Sugar', 5, 230], ['Ginger', 1, 80], ['Cardamom', 0.25, 300],
  ['Gas Cylinder', 1, 1100], ['Paper Cups', 1, 350], ['Biscuits', 3, 180], ['Water', 20, 60]];
const emps = ['Mohan', 'Dharam', 'Aadarsh', 'unknown'];

export const dummyExpenses = (() => {
  const t = parseISO(todayISO());
  return Array.from({ length: 90 }, (_, i) => {
    const it = items[i % items.length];
    return {
      id: `demo-${i}`, date: toISO(addDays(t, -Math.floor(i / 1.3))), employee: emps[(i * 3) % 4],
      product: it[0], quantity: it[1], price: it[2] + ((i * 37) % 50), receipt: '',
    };
  });
})();
