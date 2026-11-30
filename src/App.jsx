import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { ShopProvider } from './context/ShopContext';
import Navbar from './components/Navbar';
import Toast from './components/Toast';
import Footer from './components/Footer';
import RequireAdmin from './components/RequireAdmin';
import Home from './pages/Home';
import Products from './pages/Products';
import About from './pages/About';
import AdminDashboard from './pages/AdminDashboard';
import AdminProducts from './pages/AdminProducts';
import Sales from './pages/Sales';
import Purchases from './pages/Purchases';
import Inventory from './pages/Inventory';
import Expenses from './pages/Expenses';
import ProfitAnalytics from './pages/ProfitAnalytics';
import Dashboard from './pages/Dashboard';          // existing expense dashboard
import AddExpense from './pages/AddExpense';        // existing
import AllExpenses from './pages/AllExpenses';      // existing
import Reports from './pages/Reports';              // existing expense reports
import Settings from './pages/Settings';            // existing, extended

// HashRouter keeps links working on GitHub Pages. Hiding /admin routes is only a convenience:
// the Google Apps Script server refuses every admin request that has no valid session token.
export default function App() {
  return (
    <AppProvider>
      <ShopProvider>
        <HashRouter>
          <div className="flex min-h-screen flex-col">
          <Navbar />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 pb-10">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/products" element={<Products />} />
              <Route path="/about" element={<About />} />
              <Route path="/admin" element={<RequireAdmin />}>
                <Route index element={<AdminDashboard />} />
                <Route path="products" element={<AdminProducts />} />
                <Route path="sales" element={<Sales />} />
                <Route path="purchases" element={<Purchases />} />
                <Route path="inventory" element={<Inventory />} />
                <Route path="expenses" element={<Expenses />}>
                  <Route index element={<Dashboard />} />
                  <Route path="add" element={<AddExpense />} />
                  <Route path="list" element={<AllExpenses />} />
                </Route>
                <Route path="profit" element={<ProfitAnalytics />} />
                <Route path="reports" element={<Reports />} />
                <Route path="settings" element={<Settings />} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <Footer />
          </div>
          <Toast />
        </HashRouter>
      </ShopProvider>
    </AppProvider>
  );
}