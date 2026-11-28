import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { USE_DUMMY_DATA } from '../config';
import ExpenseForm from '../components/ExpenseForm';

export default function AddExpense() {
  const nav = useNavigate();
  const { configured } = useApp();
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="font-display text-2xl font-bold sm:text-3xl">Add Expense</h1>
      {USE_DUMMY_DATA && <p className="rounded-xl border border-tea-500 bg-tea-500/10 p-3 text-sm">Demo mode: saved expenses stay on this page only and are lost on refresh. Nothing goes to Google Sheets.</p>}
      {!USE_DUMMY_DATA && !configured && <p className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800">Google Apps Script URL is missing. Add it in Settings before saving.</p>}
      <ExpenseForm onSaved={() => setTimeout(() => nav('/admin/expenses'), 800)} />
    </div>
  );
}
