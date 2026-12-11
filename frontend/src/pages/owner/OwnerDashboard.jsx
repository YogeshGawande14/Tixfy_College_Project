import { Link } from 'react-router-dom';
import { CalendarDays, Monitor, Ticket } from 'lucide-react';
import Navbar from '../../components/Navbar.jsx';

/** Theatre Owner dashboard linking to screens, shows, and bookings. */
export default function OwnerDashboard() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">OWNER DASHBOARD</span>
            <h2>Theatre management<span className="accent">.</span></h2>
            <p>Manage screens, schedule shows, and monitor theatre bookings.</p>
          </div>
        </div>
        <div className="steps">
          <Link to="/owner/screens" className="step">
            <span>01</span>
            <Monitor />
            <h3>Manage Screens</h3>
            <p>Add screens and configure seat capacity for your theatre.</p>
          </Link>
          <Link to="/owner/shows" className="step">
            <span>02</span>
            <CalendarDays />
            <h3>Manage Shows</h3>
            <p>Schedule movie showtimes and set ticket prices.</p>
          </Link>
          <Link to="/owner/bookings" className="step">
            <span>03</span>
            <Ticket />
            <h3>View Bookings</h3>
            <p>Check customer bookings made for your theatre.</p>
          </Link>
        </div>
      </main>
    </div>
  );
}
