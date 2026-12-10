/** Reusable interactive seat grid for selecting available seats. */
export default function SeatGrid({ seats = [], chosen = [], onToggle }) {
  if (!seats.length) {
    return <p className="muted">No available seats returned for this show.</p>;
  }

  return (
    <div className="seat-grid">
      {seats.map((seat) => {
        const label = seat.seatNumber || `${seat.row || seat.seatRow || ''}${seat.col || seat.seatCol || ''}`;
        const isChosen = chosen.includes(seat.id);
        return (
          <button
            key={seat.id}
            type="button"
            title={`${label} · ${seat.seatType || 'REGULAR'}`}
            onClick={() => onToggle(seat.id)}
            className={`seat ${isChosen ? 'chosen' : ''}`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
