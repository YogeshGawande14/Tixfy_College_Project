import { useEffect, useState } from 'react';
import { LoaderCircle, Plus, Trash2 } from 'lucide-react';
import { api } from '../../api/client.js';
import Navbar from '../../components/Navbar.jsx';

/** Admin page to view, add, and remove theatres. */
export default function ManageTheatres() {
  const [theaters, setTheaters] = useState([]);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [cityId, setCityId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadTheaters() {
    setLoading(true);
    setError('');
    try {
      const data = await api.theaters();
      setTheaters(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadTheaters(); }, []);

  async function handleAdd(e) {
    e.preventDefault();
    setError('');
    try {
      await api.addTheater({ name, address, cityId: Number(cityId) });
      setName(''); setAddress(''); setCityId('');
      await loadTheaters();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    try {
      await api.deleteTheater(id);
      setTheaters((prev) => prev.filter((t) => (t.id || t.theaterId) !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="app-shell">
      <Navbar />
      <main className="section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">ADMIN · THEATRES</span>
            <h2>Manage theatres<span className="accent">.</span></h2>
          </div>
        </div>

        <form className="account-form" onSubmit={handleAdd}>
          <label>Theatre Name<input required value={name} onChange={(e) => setName(e.target.value)} placeholder="PVR Icon" /></label>
          <label>Address<input required value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Mall Road" /></label>
          <label>City ID<input type="number" required value={cityId} onChange={(e) => setCityId(e.target.value)} placeholder="1" /></label>
          <button className="primary-btn"><Plus size={16} /> Add theatre</button>
        </form>

        {error && <div className="alert"><b>Error</b><span>{error}</span></div>}
        {loading ? (
          <div className="loading"><LoaderCircle className="spin" /> Loading theatres…</div>
        ) : (
          <div className="movie-grid">
            {theaters.map((t) => {
              const id = t.id || t.theaterId;
              return (
                <article className="movie-card" key={id}>
                  <div className="movie-info">
                    <h3>{t.name}</h3>
                    <span>{t.address || 'Address TBA'}</span>
                    <button type="button" className="text-btn" onClick={() => handleDelete(id)}>
                      <Trash2 size={14} /> Remove theatre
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
