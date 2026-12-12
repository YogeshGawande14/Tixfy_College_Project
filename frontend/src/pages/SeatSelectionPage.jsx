import { useEffect, useState } from 'react';
import { ArrowRight, LoaderCircle, Lock } from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import Navbar from '../components/Navbar.jsx';
import SeatGrid from '../components/SeatGrid.jsx';

/** Seat selection page with 5-minute temporary seat locking. */
export default function SeatSelectionPage() {
  const { showId } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();

  const [seats, setSeats] = useState([]);
  const [chosen, setChosen] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.availableSeats(showId)
      .then((data) => setSeats(Array.isArray(data) ? data : []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [showId]);

  function toggleSeat(seatId) {
    setChosen((prev) =>
      prev.includes(seatId) ? prev.filter((id) => id !== seatId) : [...prev, seatId],
    );
  }

  async function proceed() {
    const userId = localStorage.getItem('tixify-user-id');
    const selectedSeats = seats.filter((s) => chosen.includes(s.id));
    if (!userId) {
      setError('Please sign in first so your seats can be held for 5 minutes.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const lock = await api.lockSeats({
        userId: Number(userId),
        showId: Number(showId),
        seatIds: chosen.map(Number),
      });
      navigate('/booking/confirm', {
        state: {
          movie: state?.movie,
          show: state?.show || { id: showId },
          seats: selectedSeats,
          expiresAt: lock?.expiresAt,
        },
      });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="app-shell">
      <Navbar />
      <main className="section">
        <span className="eyebrow">SELECT SEATS · 5-MIN HOLD</span>
        <h2>{state?.movie?.title || `Show #${showId}`}</h2>
        <p className="muted"><Lock size={14} /> Selected seats are temporarily locked for 5 minutes while you confirm.</p>
        {error && <div className="alert"><b>Notice</b><span>{error}</span></div>}
        {loading ? (
          <div className="loading"><LoaderCircle className="spin" /> Loading available seats…</div>
        ) : (
          <>
            <SeatGrid seats={seats} chosen={chosen} onToggle={toggleSeat} />
            <button disabled={busy || !chosen.length} onClick={proceed} className="primary-btn book-btn">
              {busy ? 'Locking seats…' : `Hold & Continue (${chosen.length} seat${chosen.length === 1 ? '' : 's'})`} <ArrowRight size={16} />
            </button>
          </>
        )}
      </main>
    </div>
  );
}
