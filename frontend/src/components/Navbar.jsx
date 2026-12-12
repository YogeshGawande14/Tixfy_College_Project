import { MapPin, Ticket } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

/** Top navigation bar shared across Tixify pages. */
export default function Navbar({ cityLabel = 'Your city' }) {
  const navigate = useNavigate();
  const userId = localStorage.getItem('tixify-user-id') || '';
  const userName = localStorage.getItem('tixify-user-name') || '';

  function handleLogout() {
    localStorage.removeItem('tixify-user-id');
    localStorage.removeItem('tixify-user-name');
    localStorage.removeItem('tixify-user-role');
    navigate('/');
  }

  return (
    <header className="topbar">
      <Link className="brand" to="/">
        <span className="brand-mark"><Ticket size={19} /></span>
        tixify<span className="brand-dot">.</span>
      </Link>
      <nav>
        <Link to="/">Explore</Link>
        <Link to="/discussions">Discussions</Link>
        <Link to="/my-bookings">My Bookings</Link>
        <Link to="/admin/login">Admin</Link>
        <Link to="/owner/login">Owner</Link>
      </nav>
      <div className="top-actions">
        <span className="location"><MapPin size={15} /> {cityLabel}</span>
        {userId ? (
          <button type="button" className="outline-btn" onClick={handleLogout}>
            {userName ? `${userName} · Sign out` : 'Sign out'}
          </button>
        ) : (
          <Link className="outline-btn" to="/login">Sign in</Link>
        )}
      </div>
    </header>
  );
}
