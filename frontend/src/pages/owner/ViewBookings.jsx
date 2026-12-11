import { useEffect, useState } from 'react';
import { LoaderCircle, Ticket } from 'lucide-react';
import { api } from '../../api/client.js';
import Navbar from '../../components/Navbar.jsx';

/** Theatre Owner page to view bookings made for their theatre. */
export default function ViewBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getOwnerBookings()
      .then((data) => setBookings(Array.isArray(data) ? data : []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="app-shell">
      <Navbar />
      <main className="section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">OWNER · BOOKINGS</span>
            <h2>Theatre bookings<span className="accent">.</span></h2>
            <p>All customer bookings for shows at your theatre.</p>
          </div>
        </div>

        {error && <div className="alert"><b>Error</b><span>{error}</span></div>}
        {loading ? (
          <div className="loading"><LoaderCircle className="spin" /> Loading bookings…</div>
        ) : bookings.length ? (
          <div className="movie-grid">
            {bookings.map((b) => (
              <article className="movie-card" key={b.id || b.bookingId}>
                <div className="movie-info">
                  <h3>Booking #{b.id || b.bookingId}</h3>
                  <span>{b.movieTitle || 'Movie'} <i>·</i> {b.showDate || 'Date TBA'}</span>
                  <p className="muted">Status: {b.status || 'CONFIRMED'}</p>
                  {b.totalPrice != null && <p><b>Total:</b> ₹{b.totalPrice}</p>}
                </div>
              </article>
            ))}
          </div>
        ) : (
          !error && (
            <div className="empty">
              <Ticket size={24} />
              <b>No bookings yet</b>
              <span>Customer bookings for your theatre will appear here.</span>
            </div>
          )
        )}
      </main>
    </div>
  );
}
