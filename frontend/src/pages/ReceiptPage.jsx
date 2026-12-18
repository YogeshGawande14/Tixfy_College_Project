import { Fragment, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookingAPI } from '../api';
import { Layout } from '../components';
import { useAuth } from '../context/AuthContext';
import { loadQrCodeLibrary } from '../utils/externalScripts';

function formatShowDate(value) {
  if (!value) return 'Date to be confirmed';
  return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function ReceiptPage() {
  const [searchParams] = useSearchParams();
  const { customerUser } = useAuth();
  const receiptId = searchParams.get('id');

  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [notFound, setNotFound] = useState(false);

  const [emailStatus, setEmailStatus] = useState(() => {
    if (!searchParams.has('emailSent')) return null;
    const wasSent = searchParams.get('emailSent') === 'true';
    return {
      sent: wasSent,
      text: wasSent
        ? 'Confirmation email sent to your registered email address.'
        : 'Booking confirmed. Email delivery is not configured; your ticket is ready below.',
    };
  });
  const [emailSending, setEmailSending] = useState(false);
  const [emailBtnSent, setEmailBtnSent] = useState(false);
  const [emailBtnLabel, setEmailBtnLabel] = useState('Email ticket');

  const qrRef = useRef(null);
  const [qrFallback, setQrFallback] = useState('');

  useEffect(() => {
    if (!receiptId || !/^\d+$/.test(receiptId)) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setNotFound(false);
    setErrorMessage('');

    Promise.all([BookingAPI.getReceipt(receiptId), BookingAPI.getById(receiptId)])
      .then(([data, booking]) => {
        if (!cancelled) setReceipt({ ...data, paymentId: booking.razorpayPaymentId });
      })
      .catch((err) => {
        if (!cancelled) setErrorMessage(err.message || 'Could not load this ticket.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [receiptId]);

  useEffect(() => {
    if (!receipt || !qrRef.current) return;
    const code = receipt.bookingCode || `TIX-${String(receipt.bookingId).padStart(6, '0')}`;
    const target = qrRef.current;
    target.replaceChildren();
    setQrFallback('');
    let cancelled = false;

    loadQrCodeLibrary()
      .then(() => {
        if (cancelled || !window.QRCode) return;
        new window.QRCode(target, {
          text: JSON.stringify({ app: 'Tixify', token: receipt.ticketToken }),
          width: 176,
          height: 176,
          colorDark: '#15171c',
          colorLight: '#ffffff',
          correctLevel: window.QRCode.CorrectLevel.H,
        });
      })
      .catch(() => {
        if (!cancelled) setQrFallback(code);
      });

    return () => {
      cancelled = true;
    };
  }, [receipt]);

  const sendBookingEmail = async () => {
    if (!receiptId || emailSending) return;
    setEmailSending(true);
    setEmailBtnLabel('Sending…');
    try {
      const result = await BookingAPI.sendConfirmationEmail(receiptId);
      const sent = result.emailSent === true;
      setEmailStatus({
        sent,
        text: sent
          ? `Confirmation email and ticket PDF sent to ${customerUser?.email || 'your email'}.`
          : result.message || 'Could not send your ticket email right now. Please try again shortly.',
      });
      setEmailBtnSent(sent);
      setEmailBtnLabel(sent ? 'Email sent' : 'Try again');
    } catch (error) {
      setEmailStatus({
        sent: false,
        text: error.message || 'Could not send the email. Please try again.',
      });
      setEmailBtnSent(false);
      setEmailBtnLabel('Try again');
    } finally {
      setEmailSending(false);
    }
  };

  const code = receipt
    ? receipt.bookingCode || `TIX-${String(receipt.bookingId).padStart(6, '0')}`
    : '';
  const statusClass = receipt?.status === 'CANCELLED' ? 'is-cancelled' : 'is-confirmed';
  const bookedAt = receipt?.bookedAt ? new Date(receipt.bookedAt).toLocaleString() : 'Just now';

  return (
    <Layout bodyClass="receipt-page">
      <main className="receipt-page-main">
        <div className="receipt-heading">
          <span className="receipt-check" aria-hidden="true" />
          <p className="eyebrow">BOOKING CONFIRMED</p>
          <h1>Your movie night is booked.</h1>
          <p>Keep this ticket handy and show the QR code at the entrance.</p>
        </div>

        <p
          id="receipt-email-status"
          className={`receipt-email-status${emailStatus?.sent ? ' is-sent' : ''}`}
          aria-live="polite"
          hidden={!emailStatus}
        >
          {emailStatus?.text || ''}
        </p>

        <div id="receipt-content" aria-live="polite">
          {loading ? (
            <div className="receipt-loading">
              <span className="receipt-spinner" />
              <p>Preparing your ticket…</p>
            </div>
          ) : notFound ? (
            <div className="receipt-error">
              <h2>Ticket not found</h2>
              <p>Open a receipt from My Bookings or make a new booking.</p>
              <Link className="btn btn-primary" to="/bookings">
                Go to my bookings
              </Link>
            </div>
          ) : errorMessage ? (
            <div className="receipt-error">
              <h2>We couldn’t load this ticket</h2>
              <p>{errorMessage}</p>
              <Link className="btn btn-primary" to="/bookings">
                Go to my bookings
              </Link>
            </div>
          ) : receipt ? (
            <article className={`ticket-card ${statusClass}`}>
              <div className="ticket-main">
                <div className="ticket-brand-row">
                  <span className="ticket-brand">Tixify</span>
                  <span className="ticket-label">MOVIE TICKET</span>
                </div>
                <div className="ticket-status">
                  <span className="ticket-status-dot" />
                  {receipt.status || 'CONFIRMED'}
                </div>
                <p className="ticket-kicker">
                  ADMIT ONE · {receipt.customerName || 'MOVIEGOER'}
                </p>
                <h2>{receipt.movieTitle || 'Your movie'}</h2>
                <p className="ticket-venue">
                  {receipt.theaterName || 'Theater'} · {receipt.cityName || ''}
                </p>
                <div className="ticket-details">
                  <div>
                    <span>DATE</span>
                    <strong>{formatShowDate(receipt.showDate)}</strong>
                  </div>
                  <div>
                    <span>SHOWTIME</span>
                    <strong>
                      {(receipt.startTime || '').slice(0, 5) || 'TBA'}
                      {receipt.endTime ? ` – ${receipt.endTime.slice(0, 5)}` : ''}
                    </strong>
                  </div>
                  <div>
                    <span>SCREEN</span>
                    <strong>{receipt.screenName || 'TBA'}</strong>
                  </div>
                  <div>
                    <span>SEATS</span>
                    <strong>
                      {(receipt.seatNumbers || []).length > 0
                        ? receipt.seatNumbers.map((seat, i) => (
                            <Fragment key={seat}>
                              {i > 0 && <span className="receipt-seat-separator">·</span>}
                              {seat}
                            </Fragment>
                          ))
                        : 'Seat details unavailable'}
                    </strong>
                  </div>
                </div>
                <div className="ticket-divider">
                  <span />
                  <span />
                </div>
                <div className="ticket-bottom-row">
                  <div>
                    <span>BOOKING REFERENCE</span>
                    <strong className="ticket-code">{code}</strong>
                  </div>
                  <div className="ticket-total">
                    <span>TOTAL PAID</span>
                    <strong>₹{Number(receipt.totalPrice || 0).toFixed(2)}</strong>
                  </div>
                </div>
                <p className="ticket-booked-at">Booked {bookedAt}</p>
                {receipt.paymentId && (
                  <p className="ticket-booked-at">Payment ID {receipt.paymentId}</p>
                )}
              </div>
              <aside className="ticket-qr-panel">
                <div className="ticket-qr-frame">
                  <div
                    id="receipt-qr"
                    ref={qrRef}
                    className={qrFallback ? 'qr-unavailable' : ''}
                    role="img"
                    aria-label={`Entry QR code for booking ${code}`}
                  >
                    {qrFallback}
                  </div>
                </div>
                <p className="ticket-scan-title">Scan at the entrance</p>
                <p className="ticket-scan-copy">
                  Secure single-use entry. The QR code can be scanned once.
                </p>
              </aside>
            </article>
          ) : null}
        </div>

        <div className="receipt-actions" id="receipt-actions" hidden={!receipt}>
          <button
            className={`receipt-action-button receipt-email-button${emailBtnSent ? ' is-sent' : ''}`}
            id="send-email-btn"
            type="button"
            aria-label="Email my ticket"
            title="Email my ticket"
            disabled={emailSending}
            onClick={sendBookingEmail}
          >
            <svg className="receipt-email-icon" viewBox="0 0 24 24" aria-hidden="true">
              <rect x="3" y="5" width="18" height="14" rx="3" />
              <path d="m4 7 8 6 8-6" />
            </svg>
            <span id="send-email-label">{emailBtnLabel}</span>
          </button>

          <button
            className="receipt-action-button"
            type="button"
            onClick={() => window.print()}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M7 8V4h10v4M7 17H5a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-2" />
              <path d="M7 14h10v6H7z" />
              <path d="M17 11h.01" />
            </svg>
            <span>Print / Save</span>
          </button>

          <Link className="receipt-secondary-link" to="/bookings">
            My bookings
          </Link>
          <Link className="receipt-secondary-link" to="/">
            Back to Tixify
          </Link>
        </div>
      </main>
    </Layout>
  );
}
