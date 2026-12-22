import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { UserAPI } from '../api';
import { Layout } from '../components';
import { ForgotPasswordPanel } from '../components/ForgotPasswordPanel';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { loginCustomer } = useAuth();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showForgotPassword, setShowForgotPassword] = useState(false);

  const handleLogin = async (event) => {
    event.preventDefault();
    try {
      const user = await UserAPI.login({ email, password });
      if (String(user.role || 'USER').toUpperCase() === 'ADMIN') {
        showToast('This is an admin account. Please use Admin Login.', 'error');
        return;
      }
      loginCustomer(user);
      showToast(`Welcome back, ${user.name}!`, 'success');
      const returnTo = searchParams.get('returnTo');
      const destination =
        returnTo && returnTo.startsWith('/') && !returnTo.startsWith('//') ? returnTo : '/';
      setTimeout(() => navigate(destination, { replace: true }), 700);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <Layout bodyClass="page-auth">
      <main className="auth-layout">
        <aside className="auth-story">
          <p className="eyebrow">WELCOME TO TIXIFY</p>
          <h1>
            Every great night starts with a <span>good story.</span>
          </h1>
          <p>Sign in to find a show, choose your seats and keep every ticket close at hand.</p>
          <div className="auth-perks">
            <span>Discover movies and theatres</span>
            <span>Choose your own seats</span>
            <span>Keep bookings together</span>
          </div>
        </aside>

        <section className="card auth-card">
          <div className="card-body" style={{ padding: '2rem' }}>
            {!showForgotPassword ? (
              <div id="login-panel">
                <h2 style={{ textAlign: 'center', marginBottom: '1.5rem', color: 'var(--white)' }}>
                  Welcome back
                </h2>
                <form id="login-form" onSubmit={handleLogin}>
                  <div className="form-group">
                    <label>Email</label>
                    <input
                      type="email"
                      id="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Password</label>
                    <input
                      type="password"
                      id="password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    className="btn btn-primary btn-block"
                    style={{ marginTop: '0.5rem' }}
                  >
                    Login
                  </button>
                </form>

                <p style={{ textAlign: 'center', marginTop: '.9rem', fontSize: '.9rem' }}>
                  <a
                    href="#forgot-password"
                    id="forgot-password-link"
                    style={{ color: 'var(--primary)', fontWeight: 600 }}
                    onClick={(e) => {
                      e.preventDefault();
                      setShowForgotPassword(true);
                    }}
                  >
                    Forgot password?
                  </a>
                </p>

                <p
                  style={{
                    textAlign: 'center',
                    marginTop: '1rem',
                    color: 'var(--text-muted)',
                    fontSize: '0.9rem',
                  }}
                >
                  Don't have an account?{' '}
                  <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 600 }}>
                    Sign Up
                  </Link>
                </p>

                <p
                  style={{
                    textAlign: 'center',
                    marginTop: '.75rem',
                    color: 'var(--text-muted)',
                    fontSize: '0.9rem',
                  }}
                >
                  Admin?{' '}
                  <Link to="/admin-login" style={{ color: 'var(--primary)', fontWeight: 600 }}>
                    Sign in to the admin workspace
                  </Link>
                </p>
              </div>
            ) : (
              <ForgotPasswordPanel
                initialEmail={email.trim()}
                onBackToLogin={() => setShowForgotPassword(false)}
                onPasswordChanged={(changedEmail) => {
                  setEmail(changedEmail);
                  setPassword('');
                  setShowForgotPassword(false);
                }}
              />
            )}
          </div>
        </section>
      </main>
    </Layout>
  );
}
