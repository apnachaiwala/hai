import { Loader2, Coffee, AlertTriangle } from 'lucide-react';

export const Loading = ({ text = 'Loading…' }) => (
  <div className="flex items-center justify-center gap-2 py-16 text-brown-700" role="status">
    <Loader2 className="animate-spin" /> {text}
  </div>
);

export const Empty = ({ text = 'No expenses found for this period.', hint = 'Add an expense or pick a different date range.' }) => (
  <div className="flex flex-col items-center gap-2 py-10 text-center text-brown-700">
    <Coffee size={36} className="text-tea-500" />
    <p className="font-semibold">{text}</p>
    <p className="text-sm">{hint}</p>
  </div>
);

export const ErrorBox = ({ message, onRetry }) => (
  <div className="card border-red-300 bg-red-50 flex flex-col sm:flex-row sm:items-center gap-3">
    <AlertTriangle className="text-red-600 shrink-0" />
    <p className="flex-1 text-red-800">{message}</p>
    {onRetry && <button className="btn-ghost" onClick={onRetry}>Try again</button>}
  </div>
);
