import { Link } from 'react-router-dom';
import { EmptyState, Layout, LoadingSpinner } from '../components';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useBookings } from '../hooks/useBookings';

export function BookingsPage() {
  const { customerUser } = useAuth();
  const { showToast } = useToast();
  const { bookings, loading, error, reload, cancelBooking } = useBookings(Boolean(customerUser));

  const handleCancel = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;
    try {
      await cancelBooking(id);
      showToast('Booking cancelled', 'success');
      reload();
    } catch (e) {
      showToast(e.message, 'error');
    }
  };

  return (
    <Layout bodyClass="page-bookings">
      <section className="page-hero">
        <div className="page-hero-inner">
          <p className="eyebrow">YOUR TICKETS</p>
          <h1>Movie plans, all in one place.</h1>
          <p>
            Review your reservations, seat details and booking status whenever you need them.
          </p>
        </div>
      </section>

      <div className="container">
        <h2 className="section-title">My Bookings</h2>
        <div id="bookings-list" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {!customerUser ? (
            <div className="empty-state">
              <div className="icon">Tickets</div>
              <p>
                Please{' '}
                <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 700 }}>
                  login
                </Link>{' '}
                to view your bookings.
              </p>
            </div>
          ) : loading ? (
            <LoadingSpinner />
          ) : error ? (
            <EmptyState message="Could not load bookings" />
          ) : bookings.length === 0 ? (
            <EmptyState message="No bookings yet. Go book a movie to see it here." />
          ) : (
            bookings.map((b) => {
              const cancelled = b.status === 'CANCELLED';
              return (
                <div
                  key={b.id}
                  className="card"
                  style={{
                    border: cancelled
                      ? '1px solid rgba(233,69,96,0.3)'
                      : '1px solid rgba(46,204,113,0.3)',
                  }}
                >
                  <div
                    className="card-body"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      flexWrap: 'wrap',
                      gap: '1rem',
                    }}
                  >
                    <div>
                      <h3 style={{ marginBottom: '0.3rem' }}>
                        {b.show?.movie?.title || 'Movie'}
                      </h3>
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                        Theatre: {b.show?.screen?.theater?.name || ''} —{' '}
                        {b.show?.screen?.name || ''}
                        <br />
                        Date: {b.show?.showDate || ''} &nbsp; Time: {b.show?.startTime || ''}
                        <br />
                        Seats: {b.seats ? b.seats.map((s) => s.seatNumber).join(', ') : 'N/A'}
                        <br />
                        Booked: {b.bookedAt ? new Date(b.bookedAt).toLocaleString() : ''}
                      </p>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div
                        style={{
                          fontSize: '1.3rem',
                          fontWeight: 700,
                          color: cancelled ? 'var(--accent)' : 'var(--success)',
                        }}
                      >
                        ₹{b.totalPrice || 0}
                      </div>
                      <span
                        className="badge"
                        style={{
                          background: cancelled
                            ? 'rgba(233,69,96,0.2)'
                            : 'rgba(46,204,113,0.2)',
                          color: cancelled ? 'var(--accent)' : 'var(--success)',
                        }}
                      >
                        {b.status}
                      </span>
                      <div className="booking-actions">
                        <Link
                          className="btn btn-sm btn-primary"
                          to={`/receipt?id=${encodeURIComponent(b.id)}`}
                        >
                          View receipt
                        </Link>
                        {b.status === 'CONFIRMED' && b.paymentStatus !== 'PAID' && (
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            onClick={() => handleCancel(b.id)}
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </Layout>
  );
}
