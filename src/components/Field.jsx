export const Field = ({ label, id, error, children, className = '' }) => (
  <div className={className}>
    <label className="label" htmlFor={id}>{label}</label>
    {children}
    {error && <p className="mt-1 text-sm text-red-700">{error}</p>}
  </div>
);
