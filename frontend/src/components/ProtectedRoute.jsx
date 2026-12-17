import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute({ children, mode = 'customer' }) {
  const { pathname, search } = useLocation();
  const { customerUser, portalUser } = useAuth();

  if (mode === 'admin') {
    const role = String(portalUser?.role || '').toUpperCase();
    const hasPortalToken = Boolean(sessionStorage.getItem('tixify_portal_token'));
    const allowed = ['ADMIN', 'SUPER_ADMIN'].includes(role);
    if (!portalUser || !hasPortalToken || !allowed) {
      return <Navigate to="/admin-login" replace />;
    }
    return children;
  }

  const customerRole = String(customerUser?.role || '').toUpperCase();
  if (customerUser && customerRole && customerRole !== 'USER') {
    const target =
      customerRole === 'THEATRE_ADMIN'
        ? '/theatre-admin'
        : ['ADMIN', 'SUPER_ADMIN'].includes(customerRole)
          ? '/super-admin'
          : '/login';
    return <Navigate to={target} replace />;
  }

  if (!customerUser) {
    const returnTo = `${pathname}${search}`;
    return <Navigate to={`/login?returnTo=${encodeURIComponent(returnTo)}`} replace />;
  }

  return children;
}
