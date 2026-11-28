import { NavLink, Outlet } from 'react-router-dom';

// Wrapper for the EXISTING expense features (dashboard, add, list) under the admin area.
export default function Expenses() {
  const tab = ({ isActive }) => `rounded-full px-4 py-2 font-medium border ${isActive ? 'border-brown-800 bg-brown-800 text-cream-100' : 'border-brown-200 bg-white'}`;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <NavLink to="/admin/expenses" end className={tab}>Expense Dashboard</NavLink>
        <NavLink to="/admin/expenses/add" className={tab}>Add Expense</NavLink>
        <NavLink to="/admin/expenses/list" className={tab}>All Expenses</NavLink>
      </div>
      <p className="rounded-xl border border-brown-200 bg-white p-3 text-sm">Expenses are <b>operating costs</b> (ingredients for chai, gas, cups, rent, wages). Items you buy to resell go under <b>Purchases</b> instead – these expenses are deducted from gross profit to get net profit.</p>
      <Outlet />
    </div>
  );
}
