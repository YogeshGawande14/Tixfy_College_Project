import { useEffect, useRef, useState } from 'react';
import { loadQrCodeLibrary } from '../utils/externalScripts';
import { Modal } from './Modal';

export function DemoPaymentModal({ session, onFinish }) {
  const qrRef = useRef(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [qrFallback, setQrFallback] = useState('');

  useEffect(() => {
    setMessage('');
    setBusy(false);
    setQrFallback('');
    if (!session || !qrRef.current) return;

    const target = qrRef.current;
    target.replaceChildren();
    let cancelled = false;

    loadQrCodeLibrary()
      .then(() => {
        if (cancelled || !window.QRCode) return;
        const payload = `tixify-demo://payment?ref=${encodeURIComponent(session.paymentReference)}&booking=${session.bookingId}&amount=${session.amount}`;
        new window.QRCode(target, {
          text: payload,
          width: 210,
          height: 210,
          colorDark: '#101116',
          colorLight: '#ffffff',
          correctLevel: window.QRCode.CorrectLevel.M,
        });
      })
      .catch(() => {
        if (!cancelled) setQrFallback('QR preview unavailable; use the demo buttons below.');
      });

    return () => {
      cancelled = true;
    };
  }, [session]);

  const handleOutcome = async (outcome) => {
    if (!session || busy) return;
    setBusy(true);
    setMessage(
      outcome === 'SUCCESS' ? 'Confirming simulated payment…' : 'Closing demo session…'
    );
    try {
      await onFinish?.(outcome, setMessage);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      isOpen={Boolean(session)}
      onClose={() => handleOutcome('CANCELLED')}
      className="demo-payment-overlay"
    >
      <div className="modal demo-payment-modal" style={{ maxWidth: '440px' }}>
        <button
          className="modal-close"
          type="button"
          aria-label="Close demo checkout"
          onClick={() => handleOutcome('CANCELLED')}
        >
          &times;
        </button>
        <p className="eyebrow">
          TIXIFY CHECKOUT <span className="demo-payment-tag">DEMO ONLY</span>
        </p>
        <h2 id="demo-payment-title">Scan to simulate UPI</h2>
        <p className="demo-payment-note">
          This QR is for display only. Scanning it will not make a real payment.
        </p>
        <div className="demo-payment-amount" id="demo-payment-amount">
          ₹{((session?.amount || 0) / 100).toFixed(2)}
        </div>
        <div className="demo-payment-qr-frame">
          <div id="demo-payment-qr" ref={qrRef} aria-label="Demo payment QR code">
            {qrFallback}
          </div>
        </div>
        <p className="demo-payment-ref">
          Demo reference:{' '}
          <strong id="demo-payment-reference">{session?.paymentReference || ''}</strong>
        </p>
        <p className="payment-message" id="demo-payment-message" role="status" aria-live="polite">
          {message}
        </p>
        <div className="demo-payment-actions">
          <button
            className="btn btn-primary"
            id="demo-payment-success"
            type="button"
            disabled={busy}
            onClick={() => handleOutcome('SUCCESS')}
          >
            Simulate success
          </button>
          <button
            className="btn btn-outline"
            id="demo-payment-fail"
            type="button"
            disabled={busy}
            onClick={() => handleOutcome('FAILED')}
          >
            Simulate failure
          </button>
        </div>
      </div>
    </Modal>
  );
}
