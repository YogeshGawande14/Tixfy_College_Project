import { useEffect, useState } from 'react';
import { ArrowRight, LoaderCircle } from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import Navbar from '../components/Navbar.jsx';
import SeatGrid from '../components/SeatGrid.jsx';

/** Seat selection page for a chosen show. */
export default function SeatSelectionPage() {
  const { showId } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();

  const [seats, setSeats] = useState([]);
  const [chosen, setChosen] = useState([]);
  const [loading, setLoading] = useState(true);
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

  function proceed() {
    const selectedSeats = seats.filter((s) => chosen.includes(s.id));
    navigate('/booking/confirm', {
      state: { movie: state?.movie, show: state?.show || { id: showId }, seats: selectedSeats },
    });
  }

  return (
    <div className="app-shell">
      <Navbar />
      <main className="section">
        <span className="eyebrow">SELECT SEATS</span>
        <h2>{state?.movie?.title || `Show #${showId}`}</h2>
        {error && <div className="alert"><b>Error</b><span>{error}</span></div>}
        {loading ? (
          <div className="loading"><LoaderCircle className="spin" /> Loading available seats…</div>
        ) : (
          <>
            <SeatGrid seats={seats} chosen={chosen} onToggle={toggleSeat} />
            <button disabled={!chosen.length} onClick={proceed} className="primary-btn book-btn">
              Continue ({chosen.length} seat{chosen.length === 1 ? '' : 's'}) <ArrowRight size={16} />
            </button>
          </>
        )}
      </main>
    </div>
  );
}
