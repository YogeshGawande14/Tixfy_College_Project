import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useWatchPartyBadge } from '../hooks/useWatchPartyBadge';
import { isStaffPortalPath } from '../utils/storage';
import { Logo } from './Logo';

export function Navbar({ rightSlot = null }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { getActiveUser, logout } = useAuth();
  const { showToast } = useToast();

  const staffPortal = isStaffPortalPath(pathname);
  const user = getActiveUser(pathname);
  const role = String(user?.role || '').toUpperCase();
  const showAdminLink = Boolean(user && ['ADMIN', 'SUPER_ADMIN'].includes(role));
  const showWatchParties = Boolean(user && !staffPortal);

  const { pendingCount } = useWatchPartyBadge(showWatchParties);

  const handleLogout = async () => {
    const redirectTo = await logout(pathname);
    if (!staffPortal) {
      showToast('Logged out successfully', 'success');
      if (!['/', '/login', '/register', '/admin-login', '/admin-register'].includes(pathname)) {
        navigate(redirectTo, { replace: true });
      }
    } else {
      navigate(redirectTo, { replace: true });
    }
  };

  return (
    <nav className="navbar">
      <Logo to="/" />

      <div className="nav-links">
        <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : '')}>
          Home
        </NavLink>

        {user && (
          <>
            <NavLink to="/movies" className={({ isActive }) => (isActive ? 'active' : '')}>
              Movies
            </NavLink>
            <NavLink to="/theaters" className={({ isActive }) => (isActive ? 'active' : '')}>
              Theaters
            </NavLink>
            <NavLink to="/bookings" className={({ isActive }) => (isActive ? 'active' : '')}>
              My Bookings
            </NavLink>
          </>
        )}

        {showAdminLink && (
          <NavLink to="/admin" className={({ isActive }) => (isActive ? 'active' : '')}>
            Admin
          </NavLink>
        )}

        {showWatchParties && (
          <NavLink
            to="/watch-parties"
            className={({ isActive }) =>
              `watch-parties-nav-link${isActive ? ' active' : ''}`
            }
            aria-label={
              pendingCount ? `Watch Parties, ${pendingCount} pending invites` : 'Watch Parties'
            }
          >
            Watch Parties{' '}
            <span
              className="watch-parties-nav-count"
              aria-hidden="true"
              hidden={pendingCount === 0}
            >
              {pendingCount > 9 ? '9+' : String(pendingCount)}
            </span>
          </NavLink>
        )}
      </div>

      {rightSlot}

      <div className="nav-user" id="nav-user">
        {user ? (
          <>
            <span className="nav-greeting">Hi, {user.name || 'there'}</span>
            <button type="button" className="btn btn-sm btn-outline" onClick={handleLogout}>
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="btn btn-sm btn-outline">
              Login
            </Link>
            <Link to="/register" className="btn btn-sm btn-primary">
              Sign Up
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}
