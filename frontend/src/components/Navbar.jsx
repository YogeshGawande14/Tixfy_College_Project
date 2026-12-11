import { MapPin, Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';

/** Top navigation bar shared across Tixify pages. */
export default function Navbar({ cityLabel = 'Your city' }) {
  return (
    <header className="topbar">
      <Link className="brand" to="/">
        <span className="brand-mark"><Ticket size={19} /></span>
        tixify<span className="brand-dot">.</span>
      </Link>
      <nav>
        <a href="/#movies">Explore</a>
        <a href="/#how">How it works</a>
        <Link to="/my-bookings">My Bookings</Link>
      </nav>
      <div className="top-actions">
        <span className="location"><MapPin size={15} /> {cityLabel}</span>
        <Link className="outline-btn" to="/login">Sign in</Link>
      </div>
    </header>
  );
}
