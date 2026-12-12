import { Link } from 'react-router-dom';
import { Building2, Film, MapPin, ShieldPlus, Users } from 'lucide-react';
import Navbar from '../../components/Navbar.jsx';

/** Super Admin overview dashboard linking to all management pages. */
export default function AdminDashboard() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">SUPER ADMIN DASHBOARD</span>
            <h2>Platform control<span className="accent">.</span></h2>
            <p>Manage theatre owner approvals, Super Admins, users, movies, and theatres.</p>
          </div>
        </div>
        <div className="steps">
          <Link to="/admin/owners" className="step">
            <span>01</span>
            <Building2 />
            <h3>Theatre Owners</h3>
            <p>Approve or reject theatre owner registration requests.</p>
          </Link>
          <Link to="/admin/super-admins" className="step">
            <span>02</span>
            <ShieldPlus />
            <h3>Add Super Admin</h3>
            <p>Create additional Super Admin logins with full access.</p>
          </Link>
          <Link to="/admin/users" className="step">
            <span>03</span>
            <Users />
            <h3>Manage Users</h3>
            <p>View registered customers and owners or remove accounts.</p>
          </Link>
          <Link to="/admin/movies" className="step">
            <span>04</span>
            <Film />
            <h3>Manage Movies</h3>
            <p>Add new releases, edit movie details, or remove old titles.</p>
          </Link>
          <Link to="/admin/theatres" className="step">
            <span>05</span>
            <MapPin />
            <h3>Manage Theatres</h3>
            <p>Add, update, or remove partner cinema locations.</p>
          </Link>
        </div>
      </main>
    </div>
  );
}
