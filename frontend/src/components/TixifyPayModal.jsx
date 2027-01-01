import { useEffect, useRef, useState } from 'react';
import { loadQrCodeLibrary } from '../utils/externalScripts';
import { Modal } from './Modal';

export function TixifyPayModal({
  session,
  status = 'waiting',
  txnid = '',
  error = '',
  busy = false,
  onCancel,
  onRetry,
  onElapsed,
}) {
  const qrRef = useRef(null);
  const [seconds, setSeconds] = useState(10);
  const [qrError, setQrError] = useState('');

  useEffect(() => {
    setSeconds(10);
    setQrError('');
    if (!session || status !== 'waiting' || !qrRef.current) return undefined;

    const target = qrRef.current;
    target.replaceChildren();
    let cancelled = false;
    const payload = `tixify-test://pay?booking=${session.bookingId}&amount=${session.amountPaise}`;

    loadQrCodeLibrary()
      .then(() => {
        if (cancelled || !window.QRCode) return;
        new window.QRCode(target, {
          text: payload,
          width: 200,
          height: 200,
          colorDark: '#132b52',
          colorLight: '#ffffff',
          correctLevel: window.QRCode.CorrectLevel.M,
        });
      })
      .catch(() => {
        if (!cancelled) setQrError('QR preview unavailable. Please try again.');
      });

    return () => {
      cancelled = true;
    };
  }, [session, status]);

  useEffect(() => {
    if (!session || status !== 'waiting') return undefined;
    let remaining = 10;
    const timer = setInterval(() => {
      remaining -= 1;
      setSeconds(remaining);
      if (remaining <= 0) {
        clearInterval(timer);
        onElapsed?.();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [session, status, onElapsed]);

  const booking = session?.booking;
  const show = booking?.show || {};
  const theater = show.screen?.theater || {};
  const seatCodes = (booking?.seats || []).map((seat) => seat.seatNumber).join(', ');

  return (
    <Modal
      isOpen={Boolean(session)}
      onClose={() => !busy && onCancel?.()}
      className="tixify-pay-overlay"
    >
      <section className="modal tixify-pay-modal" aria-labelledby="tixify-pay-title">
        <header className="tixify-pay-header">
          <span className="tixify-pay-brand-coin" aria-hidden="true">₹</span>
          <div className="tixify-pay-brand-copy">
            <strong id="tixify-pay-title">Tixify Pay</strong>
            <span>Quick checkout for your movie night</span>
          </div>
          <span className="tixify-pay-method">QR PAY</span>
        </header>

        {status === 'waiting' ? (
          <>
            <div className="tixify-pay-summary">
              <div className="tixify-pay-detail">
                <span>Movie</span>
                <strong>{show.movie?.title || 'Movie'}</strong>
              </div>
              <div className="tixify-pay-detail">
                <span>Theatre</span>
                <strong>{theater.name || 'Theatre'} · {show.screen?.name || 'Screen'}</strong>
              </div>
              <div className="tixify-pay-detail">
                <span>Showtime</span>
                <strong>{show.showDate || ''} · {(show.startTime || '').slice(0, 5)}</strong>
              </div>
              <div className="tixify-pay-detail">
                <span>Seats</span>
                <strong className="tixify-pay-seat-codes">{seatCodes || '—'}</strong>
              </div>
              <div className="tixify-pay-total">
                <span className="tixify-pay-total-coin" aria-hidden="true">₹</span>
                <span><small>Amount to pay</small><strong>₹{Number(booking?.totalPrice || 0).toFixed(2)}</strong></span>
              </div>
            </div>

            <div className="tixify-pay-scan-heading">
              <span>Scan QR to continue</span>
              <span className="tixify-pay-time">00:{String(seconds).padStart(2, '0')}</span>
            </div>
            <div className="tixify-pay-qr-frame">
              <div className="tixify-pay-qr-code" ref={qrRef} aria-label="Tixify Pay QR code" />
              {qrError && <small className="tixify-pay-qr-error">{qrError}</small>}
              {!qrError && <span className="tixify-pay-scan-line" aria-hidden="true" />}
            </div>
            <p className="tixify-pay-countdown" role="status" aria-live="polite">
              <span className="tixify-pay-live-dot" aria-hidden="true" /> Waiting for payment
            </p>
            <div className="tixify-pay-progress" aria-hidden="true">
              <span style={{ animationDuration: '10s' }} />
            </div>
            <p className="tixify-pay-disclosure">Demo checkout · No money is collected</p>
            <button className="tixify-pay-cancel" type="button" disabled={busy} onClick={onCancel}>
              {busy ? 'Please wait…' : 'Cancel payment'}
            </button>
          </>
        ) : status === 'success' ? (
          <div className="tixify-pay-success" role="status">
            <span className="tixify-pay-success-coin" aria-hidden="true">✓</span>
            <p className="tixify-pay-success-label">PAYMENT COMPLETE</p>
            <h2>Payment successful</h2>
            <p className="tixify-pay-transaction">Transaction ID <strong>{txnid}</strong></p>
            <small>Your ticket is ready. Taking you there…</small>
          </div>
        ) : (
          <div className="tixify-pay-error" role="alert">
            <h2>Payment could not be confirmed</h2>
            <p>{error || 'Please try the checkout again.'}</p>
            <button className="btn btn-primary" type="button" disabled={busy} onClick={onRetry}>
              Retry payment
            </button>
            <button className="tixify-pay-cancel" type="button" disabled={busy} onClick={onCancel}>
              Cancel
            </button>
          </div>
        )}
      </section>
    </Modal>
  );
}
