import { useState } from 'react';
import { UserAPI } from '../api';
import { useToast } from '../context/ToastContext';

export function ForgotPasswordPanel({ initialEmail = '', onBackToLogin, onPasswordChanged }) {
  const { showToast } = useToast();
  const [step, setStep] = useState('email'); // 'email' | 'code' | 'password'
  const [emailInput, setEmailInput] = useState(initialEmail);
  const [resetEmail, setResetEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [verifiedCode, setVerifiedCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [helpText, setHelpText] = useState(
    'Enter your account email. We’ll send a 5-digit code if it is registered.'
  );
  const [submitting, setSubmitting] = useState(false);

  const requestResetCode = async (event, resend = false) => {
    event?.preventDefault();
    const targetEmail = (resend ? resetEmail : emailInput).trim();
    setSubmitting(true);
    try {
      const response = await UserAPI.requestPasswordReset({ email: targetEmail });
      if (response.valid === false) {
        throw new Error(response.message || 'Email delivery is not configured.');
      }
      setResetEmail(targetEmail);
      setStep('code');
      setHelpText(
        response.message ||
          'If this email is registered, a code has been sent. Check your inbox and spam folder.'
      );
      showToast('Check your email for the reset code.', 'success');
    } catch (error) {
      showToast(error.message || 'Could not request a reset code.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const verifyResetCode = async (event) => {
    event.preventDefault();
    const code = resetCode.trim();
    setSubmitting(true);
    try {
      const result = await UserAPI.verifyPasswordResetCode({ email: resetEmail, code });
      if (!result.valid) {
        throw new Error(result.message || 'The code could not be verified.');
      }
      setVerifiedCode(code);
      setStep('password');
      setHelpText('Choose a new password and enter it again to confirm.');
    } catch (error) {
      showToast(error.message || 'The code is invalid or expired.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const saveNewPassword = async (event) => {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      showToast('The passwords do not match.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const response = await UserAPI.resetPassword({
        email: resetEmail,
        code: verifiedCode,
        newPassword,
        confirmPassword,
      });
      showToast(response.message || 'Password changed. You can now sign in.', 'success');
      onPasswordChanged?.(resetEmail);
    } catch (error) {
      showToast(error.message || 'Could not change the password.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="forgot-password-panel" aria-live="polite">
      <h2 style={{ marginBottom: '.5rem', color: 'var(--white)' }}>Reset your password</h2>
      <p
        id="reset-help"
        style={{ marginBottom: '1.25rem', color: 'var(--text-muted)', lineHeight: 1.6 }}
      >
        {helpText}
      </p>

      {step === 'email' && (
        <form id="reset-email-form" onSubmit={(e) => requestResetCode(e, false)}>
          <div className="form-group">
            <label htmlFor="reset-email">Email</label>
            <input
              type="email"
              id="reset-email"
              autoComplete="email"
              placeholder="you@example.com"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              required
            />
          </div>
          <button
            type="submit"
            id="send-reset-code-button"
            className="btn btn-primary btn-block"
            disabled={submitting}
          >
            {submitting ? 'Sending…' : 'Send verification code'}
          </button>
        </form>
      )}

      {step === 'code' && (
        <form id="verify-reset-code-form" onSubmit={verifyResetCode}>
          <div className="form-group">
            <label htmlFor="reset-code">5-digit email code</label>
            <input
              type="text"
              id="reset-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{5}"
              maxLength={5}
              placeholder="Enter the code"
              value={resetCode}
              onChange={(e) => setResetCode(e.target.value)}
              required
            />
          </div>
          <button
            type="submit"
            id="verify-reset-code-button"
            className="btn btn-primary btn-block"
            disabled={submitting}
          >
            {submitting ? 'Verifying…' : 'Verify code'}
          </button>
          <button
            type="button"
            id="resend-reset-code-button"
            className="btn btn-outline btn-block"
            style={{ marginTop: '.65rem' }}
            disabled={submitting}
            onClick={() => requestResetCode(null, true)}
          >
            {submitting ? 'Sending…' : 'Send another code'}
          </button>
        </form>
      )}

      {step === 'password' && (
        <form id="new-password-form" onSubmit={saveNewPassword}>
          <div className="form-group">
            <label htmlFor="new-password">New password</label>
            <input
              type="password"
              id="new-password"
              autoComplete="new-password"
              minLength={8}
              placeholder="At least 8 characters"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="confirm-new-password">Confirm new password</label>
            <input
              type="password"
              id="confirm-new-password"
              autoComplete="new-password"
              minLength={8}
              placeholder="Enter it again"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>
          <button
            type="submit"
            id="save-new-password-button"
            className="btn btn-primary btn-block"
            disabled={submitting}
          >
            {submitting ? 'Changing password…' : 'Change password'}
          </button>
        </form>
      )}

      <p style={{ textAlign: 'center', marginTop: '1rem', fontSize: '.9rem' }}>
        <a
          href="#login"
          id="back-to-login-link"
          style={{ color: 'var(--primary)', fontWeight: 600 }}
          onClick={(e) => {
            e.preventDefault();
            onBackToLogin?.();
          }}
        >
          Back to login
        </a>
      </p>
    </section>
  );
}
