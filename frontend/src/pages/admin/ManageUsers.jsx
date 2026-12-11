import { useEffect, useState } from 'react';
import { LoaderCircle, Trash2 } from 'lucide-react';
import { api } from '../../api/client.js';
import Navbar from '../../components/Navbar.jsx';

/** Admin page to view and remove user accounts. */
export default function ManageUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadUsers() {
    setLoading(true);
    setError('');
    try {
      const data = await api.getUsers();
      setUsers(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadUsers(); }, []);

  async function handleDelete(id) {
    try {
      await api.deleteUser(id);
      setUsers((prev) => prev.filter((u) => (u.id || u.userId) !== id));
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <div className="app-shell">
      <Navbar />
      <main className="section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">ADMIN · USERS</span>
            <h2>Manage users<span className="accent">.</span></h2>
          </div>
        </div>
        {error && <div className="alert"><b>Error</b><span>{error}</span></div>}
        {loading ? (
          <div className="loading"><LoaderCircle className="spin" /> Loading users…</div>
        ) : (
          <div className="movie-grid">
            {users.map((u) => {
              const id = u.id || u.userId;
              return (
                <article className="movie-card" key={id}>
                  <div className="movie-info">
                    <h3>{u.name || 'Unnamed user'}</h3>
                    <span>{u.email} <i>·</i> {u.role || 'CUSTOMER'}</span>
                    <button type="button" className="text-btn" onClick={() => handleDelete(id)}>
                      <Trash2 size={14} /> Remove user
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
