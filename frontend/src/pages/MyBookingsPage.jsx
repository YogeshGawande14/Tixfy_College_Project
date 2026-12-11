import { useEffect, useState } from 'react';
import { CalendarDays, LoaderCircle, Ticket } from 'lucide-react';
import { api } from '../api/client.js';
import Navbar from '../components/Navbar.jsx';

/** Customer booking history page ("View My Bookings"). */
export default function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const userId = localStorage.getItem('tixify-user-id') || '';

  useEffect(() => {
    if (!userId) {
      setLoading(false);
      return;
    }
    api.getMyBookings(userId)
      .then((data) => setBookings(Array.isArray(data) ? data : []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [userId]);

  return (
    <div className="app-shell">
      <Navbar />
      <main className="section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">YOUR TICKETS</span>
            <h2>My bookings<span className="accent">.</span></h2>
            <p>View your confirmed and past cinema bookings.</p>
          </div>
        </div>

        {!userId && (
          <div className="empty">
            <Ticket size={24} />
            <b>Sign in to view your bookings</b>
            <span>Please sign in from the home page first.</span>
          </div>
        )}

        {error && <div className="alert"><b>Could not load bookings.</b><span>{error}</span></div>}

        {loading && (
          <div className="loading"><LoaderCircle className="spin" /> Loading your bookings…</div>
        )}

        {userId && !loading && !error && !bookings.length && (
          <div className="empty">
            <CalendarDays size={24} />
            <b>No bookings yet</b>
            <span>Pick a movie from the home page to book your first seat.</span>
          </div>
        )}

        {bookings.length > 0 && (
          <div className="movie-grid">
            {bookings.map((b) => (
              <article className="movie-card" key={b.id || b.bookingId}>
                <div className="movie-info">
                  <h3>{b.movieTitle || b.show?.movie?.title || `Booking #${b.id || b.bookingId}`}</h3>
                  <span>
                    {b.showDate || b.show?.showDate || 'Date TBA'} <i>·</i> {b.startTime || b.show?.startTime || 'Time TBA'}
                  </span>
                  <p className="muted">
                    Seats: {Array.isArray(b.seats) ? b.seats.map((s) => s.seatNumber || s).join(', ') : b.seatNumbers || '—'}
                  </p>
                  <p>
                    <b>Status:</b> {b.status || 'CONFIRMED'}
                    {b.totalPrice != null ? ` · ₹${b.totalPrice}` : ''}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
