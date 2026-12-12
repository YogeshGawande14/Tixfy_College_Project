import { useEffect, useState } from 'react';
import { ArrowRight, Clock } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api/client.js';
import Navbar from '../components/Navbar.jsx';

/** Booking summary and confirmation page with live 5-minute lock countdown. */
export default function BookingConfirmPage() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(() => {
    if (!state?.expiresAt) return null;
    const diff = Math.floor((new Date(state.expiresAt).getTime() - Date.now()) / 1000);
    return diff > 0 ? diff : 0;
  });

  useEffect(() => {
    if (secondsLeft === null || secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  const userId = localStorage.getItem('tixify-user-id') || '';
  const show = state?.show;
  const seats = state?.seats || [];
  const movie = state?.movie;

  const formatTimer = (secs) => {
    const m = Math.floor(secs / 60);
    const s = String(secs % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  async function confirmBooking() {
    if (!userId) {
      setNotice('Please sign in first to confirm your booking.');
      return;
    }
    if (!show?.id || !seats.length) {
      setNotice('Missing show or seat selection.');
      return;
    }
    if (secondsLeft === 0) {
      setNotice('Your 5-minute seat hold expired. Please select seats again.');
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

        {secondsLeft !== null && (
          <div className="alert">
            <b><Clock size={14} /> Seat Hold Timer: {formatTimer(secondsLeft)}</b>
            <span>{secondsLeft > 0 ? 'Complete your booking before the timer expires.' : 'Hold expired — please go back and pick seats again.'}</span>
          </div>
        )}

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

        <button disabled={busy || !seats.length || secondsLeft === 0} onClick={confirmBooking} className="primary-btn book-btn">
          {busy ? 'Confirming…' : 'Confirm booking'} <ArrowRight size={16} />
        </button>

        {notice && <p className="form-note">{notice}</p>}
      </main>
    </div>
  );
}
