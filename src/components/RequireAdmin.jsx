import { Navigate, Outlet } from 'react-router-dom';
import { useApp } from '../context/AppContext';

// Convenience only (hides admin screens). Real protection is the server refusing every admin request without a valid token.
export default function RequireAdmin() {
  const { isAdmin } = useApp();
  return isAdmin ? <Outlet /> : <Navigate to="/" replace />;
}
