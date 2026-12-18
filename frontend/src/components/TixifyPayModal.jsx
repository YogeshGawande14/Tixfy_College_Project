import { useEffect, useRef, useState } from 'react';
import { loadQrCodeLibrary } from '../utils/externalScripts';
import { Modal } from './Modal';

export function TixifyPayModal({ session, status = 'waiting', txnid = '', error = '', busy = false, onCancel, onRetry, onElapsed }) {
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
    loadQrCodeLibrary().then(() => {
      if (!cancelled && window.QRCode) {
        new window.QRCode(target, { text: payload, width: 190, height: 190, colorDark: '#111827', colorLight: '#ffffff', correctLevel: window.QRCode.CorrectLevel.M });
      }
    }).catch(() => {
      if (!cancelled) setQrError('QR preview could not load. The local test countdown can still finish.');
    });
    return () => { cancelled = true; };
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
    <Modal isOpen={Boolean(session)} onClose={() => !busy && onCancel?.()} className="tixify-pay-overlay">
      <section className="modal tixify-pay-modal" aria-labelledby="tixify-pay-title">
        <header className="tixify-pay-brand">
          <svg viewBox="0 0 40 40" aria-hidden="true"><rect x="2" y="2" width="36" height="36" rx="12"/><path d="M12 14h16M20 14v14m-5-8h10"/></svg>
          <span><strong id="tixify-pay-title">Tixify Pay</strong><small>Fast. Seamless. Built for Movie Nights.</small></span>
        </header>
        <div className="tixify-pay-test-note">TEST MODE · No real money is charged</div>
        {status === 'waiting' ? (
          <>
            <div className="tixify-pay-summary">
              <div><span>Movie</span><strong>{show.movie?.title || 'Movie'}</strong></div>
              <div><span>Theatre</span><strong>{theater.name || 'Theatre'} · {show.screen?.name || 'Screen'}</strong></div>
              <div><span>Showtime</span><strong>{show.showDate || ''} · {(show.startTime || '').slice(0, 5)}</strong></div>
              <div><span>Seats</span><strong>{seatCodes || '—'}</strong></div>
              <div className="tixify-pay-total"><span>Payable amount</span><strong>₹{Number(booking?.totalPrice || 0).toFixed(2)}</strong></div>
            </div>
            <div className="tixify-pay-qr-frame"><div ref={qrRef} aria-label="Tixify Pay test QR code" />{qrError && <small>{qrError}</small>}</div>
            <p className="tixify-pay-countdown" role="status" aria-live="polite">Waiting for payment... {seconds}s</p>
            <div className="tixify-pay-progress"><span style={{ animationDuration: '10s' }} /></div>
          </>
        ) : status === 'success' ? (
          <div className="tixify-pay-success" role="status">
            <span className="tixify-pay-check" aria-hidden="true">✓</span>
            <h2>Payment Successful</h2>
            <p>Transaction ID: <strong>{txnid}</strong></p>
            <small>Opening your ticket…</small>
          </div>
        ) : (
          <div className="tixify-pay-error" role="alert">
            <h2>Payment could not be confirmed</h2><p>{error || 'Please retry this local test payment.'}</p>
            <button className="btn btn-primary" type="button" disabled={busy} onClick={onRetry}>Retry confirmation</button>
          </div>
        )}
        {status !== 'success' && <button className="btn btn-outline tixify-pay-cancel" type="button" disabled={busy} onClick={onCancel}>{busy ? 'Please wait…' : 'Cancel'}</button>}
      </section>
    </Modal>
  );
}
