import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api/client.js';
import Navbar from '../components/Navbar.jsx';

/** Booking summary and final confirmation page. */
export default function BookingConfirmPage() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  const userId = localStorage.getItem('tixify-user-id') || '';
  const show = state?.show;
  const seats = state?.seats || [];
  const movie = state?.movie;

  async function confirmBooking() {
    if (!userId) {
      setNotice('Please sign in first to confirm your booking.');
      return;
    }
    if (!show?.id || !seats.length) {
      setNotice('Missing show or seat selection.');
      return;
    }
    setBusy(true);
    setNotice('');
    try {
      const created = await api.createBooking({
        userId: Number(userId),
        showId: Number(show.id),
        seatIds: seats.map((s) => Number(s.id)),
      });
      setNotice(`Booking confirmed${created?.id ? ` · booking #${created.id}` : ''}.`);
      setTimeout(() => navigate('/my-bookings'), 1200);
    } catch (e) {
      setNotice(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="app-shell">
      <Navbar />
      <main className="section">
        <span className="eyebrow">BOOKING SUMMARY</span>
        <h2>Confirm your tickets<span className="accent">.</span></h2>

        <div className="movie-card">
          <div className="movie-info">
            <h3>{movie?.title || `Show #${show?.id || '—'}`}</h3>
            <p className="muted">
              Date: {show?.showDate || 'TBA'} · Time: {show?.startTime || 'TBA'}
            </p>
            <p className="muted">
              Selected Seats: {seats.map((s) => s.seatNumber || s.id).join(', ') || 'None'}
            </p>
          </div>
        </div>

        {!userId && (
          <p className="muted">
            Not signed in? <Link to="/login">Sign in here</Link> before confirming.
          </p>
        )}

        <button disabled={busy || !seats.length} onClick={confirmBooking} className="primary-btn book-btn">
          {busy ? 'Confirming…' : 'Confirm booking'} <ArrowRight size={16} />
        </button>

        {notice && <p className="form-note">{notice}</p>}
      </main>
    </div>
  );
}
