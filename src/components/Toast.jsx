import { CheckCircle2, XCircle, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function Toast() {
  const { toast, setToast } = useApp();
  if (!toast) return null;
  const ok = toast.type === 'success';
  return (
    <div role="alert" className={`fixed z-50 bottom-4 left-4 right-4 sm:left-auto sm:w-96 flex items-start gap-3 rounded-xl p-4 shadow-lg text-white ${ok ? 'bg-leaf-600' : 'bg-red-700'}`}>
      {ok ? <CheckCircle2 /> : <XCircle />}
      <p className="flex-1">{toast.msg}</p>
      <button onClick={() => setToast(null)} aria-label="Close"><X size={18} /></button>
    </div>
  );
}
