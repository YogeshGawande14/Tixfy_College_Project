import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserAPI } from '../api';
import { Layout } from '../components';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function RegisterPage() {
  const navigate = useNavigate();
  const { loginCustomer } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [verificationMethod, setVerificationMethod] = useState('EMAIL');
  const [verificationCode, setVerificationCode] = useState('');
  const [sentVerification, setSentVerification] = useState(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [statusIsError, setStatusIsError] = useState(false);
  const [sendingCode, setSendingCode] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const emailRef = useRef(null);
  const phoneRef = useRef(null);
  const codeRef = useRef(null);

  const phoneMode = verificationMethod === 'PHONE';

  const clearSentCode = (message = '') => {
    setSentVerification(null);
    setVerificationCode('');
    setStatusMessage(message);
    setStatusIsError(Boolean(message));
  };

  const handleMethodChange = (method) => {
    setVerificationMethod(method);
    clearSentCode('');
  };

  const handleEmailChange = (value) => {
    setEmail(value);
    if (sentVerification) {
      clearSentCode('Contact changed. Send a new verification code.');
    }
  };

  const handlePhoneChange = (value) => {
    setPhone(value);
    if (sentVerification) {
      clearSentCode('Contact changed. Send a new verification code.');
    }
  };

  const handleSendCode = async () => {
    if (!emailRef.current?.reportValidity()) return;
    if (phoneMode && !phoneRef.current?.reportValidity()) return;

    setSendingCode(true);
    try {
      const request = {
        method: verificationMethod,
        email: email.trim(),
        phone: phoneMode ? phone.trim() : null,
      };
      const result = await UserAPI.sendRegistrationVerificationCode(request);
      setSentVerification(request);
      setStatusMessage(result.message || 'Code sent. Check your inbox or messages.');
      setStatusIsError(false);
      setTimeout(() => codeRef.current?.focus(), 0);
    } catch (err) {
      setStatusMessage(err.message || "Couldn't send verification code right now. Please try again shortly.");
      setStatusIsError(true);
    } finally {
      setSendingCode(false);
    }
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    if (!sentVerification || !verificationCode.trim()) {
      setStatusMessage('Send and enter your verification code to continue.');
      setStatusIsError(true);
      return;
    }

    setSubmitting(true);
    const data = {
      name: name.trim(),
      email: email.trim(),
      phone: sentVerification.method === 'PHONE' ? phone.trim() : null,
      password,
      verificationMethod: sentVerification.method,
      verificationCode: verificationCode.trim(),
    };

    try {
      await UserAPI.register(data);
      const user = await UserAPI.login({ email: data.email, password: data.password });
      loginCustomer(user);
      showToast('Account created successfully!', 'success');
      setTimeout(() => navigate('/', { replace: true }), 1000);
    } catch (err) {
      setStatusMessage(
        err.message || 'Could not verify your code. Please check it and try again.'
      );
      setStatusIsError(true);
      setSubmitting(false);
    }
  };

  return (
    <Layout bodyClass="page-auth">
      <main className="auth-layout">
        <aside className="auth-story">
          <p className="eyebrow">YOUR MOVIE JOURNEY</p>
          <h1>
            Make room for more <span>movie nights.</span>
          </h1>
          <p>
            Create your account to explore the latest films, pick your seats and keep your bookings
            together.
          </p>
          <div className="auth-perks">
            <span>One place for your tickets</span>
            <span>Browse cinemas by city</span>
            <span>Quick and simple booking</span>
          </div>
        </aside>

        <section className="card auth-card">
          <div className="card-body register-card-body">
            <h2>Create account</h2>
            <form id="register-form" onSubmit={handleRegister}>
              <div className="form-group">
                <label htmlFor="name">Full Name</label>
                <input
                  type="text"
                  id="name"
                  placeholder="Your name"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="email">Email</label>
                <input
                  ref={emailRef}
                  type="email"
                  id="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => handleEmailChange(e.target.value)}
                  required
                />
              </div>

              <fieldset className="form-group register-verification">
                <div className="verification-heading">
                  <legend>Verify via</legend>
                  <div
                    className="verification-segmented"
                    role="radiogroup"
                    aria-label="Choose verification method"
                  >
                    <label>
                      <input
                        type="radio"
                        name="verification-method"
                        value="EMAIL"
                        checked={verificationMethod === 'EMAIL'}
                        onChange={() => handleMethodChange('EMAIL')}
                      />
                      <span>Email OTP</span>
                    </label>
                    <label>
                      <input
                        type="radio"
                        name="verification-method"
                        value="PHONE"
                        checked={verificationMethod === 'PHONE'}
                        onChange={() => handleMethodChange('PHONE')}
                      />
                      <span>Phone OTP</span>
                    </label>
                  </div>
                </div>
                <small id="verification-helper">
                  {phoneMode
                    ? 'Your verified mobile is saved for future bookings.'
                    : "We'll send a 6-digit code to your email."}
                </small>
              </fieldset>

              <div className="form-group" id="register-phone-group" hidden={!phoneMode}>
                <label htmlFor="phone">Mobile number</label>
                <input
                  ref={phoneRef}
                  type="tel"
                  id="phone"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  pattern="[6-9][0-9]{9}"
                  maxLength={10}
                  placeholder="10-digit Indian number"
                  value={phone}
                  onChange={(e) => handlePhoneChange(e.target.value)}
                  required={phoneMode}
                />
              </div>

              <button
                type="button"
                className="btn btn-outline btn-block"
                id="send-verification-code"
                disabled={sendingCode}
                onClick={handleSendCode}
              >
                {sendingCode ? 'Sending code…' : 'Send verification code'}
              </button>

              <p
                id="verification-status"
                className={`register-status${statusIsError ? ' is-error' : ''}`}
                role="status"
                aria-live="polite"
                hidden={!statusMessage}
              >
                {statusMessage}
              </p>

              <div
                className="form-group"
                id="verification-code-group"
                hidden={!sentVerification}
              >
                <label htmlFor="verification-code">6-digit verification code</label>
                <input
                  ref={codeRef}
                  type="text"
                  id="verification-code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  required={Boolean(sentVerification)}
                  pattern="[0-9]{6}"
                  maxLength={6}
                  placeholder="Enter the code"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="password">Password</label>
                <input
                  type="password"
                  id="password"
                  placeholder="At least 8 characters"
                  autoComplete="new-password"
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              <button
                type="submit"
                id="create-account-button"
                className="btn btn-primary btn-block"
                disabled={!sentVerification || submitting}
              >
                {submitting ? 'Verifying…' : 'Verify and create account'}
              </button>
            </form>

            <p className="register-login-link">
              Already have an account? <Link to="/login">Login</Link>
            </p>
          </div>
        </section>
      </main>
    </Layout>
  );
}
