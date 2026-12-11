import { useEffect, useState } from 'react';
import { CalendarDays, LoaderCircle, Plus } from 'lucide-react';
import { api } from '../../api/client.js';
import Navbar from '../../components/Navbar.jsx';

/** Theatre Owner page to view and schedule movie shows. */
export default function ManageShows() {
  const [shows, setShows] = useState([]);
  const [movieId, setMovieId] = useState('');
  const [screenId, setScreenId] = useState('');
  const [showDate, setShowDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [ticketPrice, setTicketPrice] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadShows() {
    setLoading(true);
    setError('');
    try {
      const data = await api.getOwnerShows();
      setShows(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadShows(); }, []);

  async function handleAdd(e) {
    e.preventDefault();
    setError('');
    try {
      await api.addShow({
        movieId: Number(movieId),
        screenId: Number(screenId),
        showDate,
        startTime,
        ticketPrice: Number(ticketPrice),
      });
      setMovieId(''); setScreenId(''); setShowDate(''); setStartTime(''); setTicketPrice('');
      await loadShows();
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
            <span className="eyebrow">OWNER · SHOWS</span>
            <h2>Manage shows<span className="accent">.</span></h2>
          </div>
        </div>

        <form className="account-form" onSubmit={handleAdd}>
          <label>Movie ID<input type="number" required value={movieId} onChange={(e) => setMovieId(e.target.value)} placeholder="1" /></label>
          <label>Screen ID<input type="number" required value={screenId} onChange={(e) => setScreenId(e.target.value)} placeholder="1" /></label>
          <label>Show Date<input type="date" required value={showDate} onChange={(e) => setShowDate(e.target.value)} /></label>
          <label>Start Time<input type="time" required value={startTime} onChange={(e) => setStartTime(e.target.value)} /></label>
          <label>Ticket Price (₹)<input type="number" required value={ticketPrice} onChange={(e) => setTicketPrice(e.target.value)} placeholder="200" /></label>
          <button className="primary-btn"><Plus size={16} /> Add show</button>
        </form>

        {error && <div className="alert"><b>Error</b><span>{error}</span></div>}
        {loading ? (
          <div className="loading"><LoaderCircle className="spin" /> Loading shows…</div>
        ) : (
          <div className="movie-grid">
            {shows.map((s) => (
              <article className="movie-card" key={s.id || s.showId}>
                <div className="movie-info">
                  <h3>{s.movieTitle || `Movie #${s.movieId || s.movie?.id}`}</h3>
                  <span>
                    <CalendarDays size={14} /> {s.showDate || 'Date TBA'} <i>·</i> {s.startTime || 'Time TBA'}
                  </span>
                  <p className="muted">Price: ₹{s.ticketPrice ?? '—'}</p>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
