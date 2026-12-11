import { Link } from 'react-router-dom';
import { Film, MapPin, Users } from 'lucide-react';
import Navbar from '../../components/Navbar.jsx';

/** Admin overview dashboard linking to management pages. */
export default function AdminDashboard() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">ADMIN DASHBOARD</span>
            <h2>Platform control<span className="accent">.</span></h2>
            <p>Choose a section below to manage Tixify data.</p>
          </div>
        </div>
        <div className="steps">
          <Link to="/admin/users" className="step">
            <span>01</span>
            <Users />
            <h3>Manage Users</h3>
            <p>View registered customers and owners or remove accounts.</p>
          </Link>
          <Link to="/admin/movies" className="step">
            <span>02</span>
            <Film />
            <h3>Manage Movies</h3>
            <p>Add new releases, edit movie details, or remove old titles.</p>
          </Link>
          <Link to="/admin/theatres" className="step">
            <span>03</span>
            <MapPin />
            <h3>Manage Theatres</h3>
            <p>Add, update, or remove partner cinema locations.</p>
          </Link>
        </div>
      </main>
    </div>
  );
}
