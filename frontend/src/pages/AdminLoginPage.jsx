import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserAPI } from '../api';
import { Layout } from '../components';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const { loginPortal } = useAuth();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [setupAvailable, setSetupAvailable] = useState(false);

  useEffect(() => {
    UserAPI.isAdminSetupAvailable()
      .then((available) => setSetupAvailable(Boolean(available)))
      .catch(() => setSetupAvailable(false));
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      const user = await UserAPI.portalLogin({ email: email.trim(), password });
      if (String(user.role || '').toUpperCase() !== 'SUPER_ADMIN') {
        showToast('This account does not have Super Admin access.', 'error');
        return;
      }
      loginPortal(user);
      navigate('/super-admin', { replace: true });
    } catch (error) {
      showToast(
        error.message || 'Could not sign in. Check your credentials and try again.',
        'error'
      );
    }
  };

  return (
    <Layout bodyClass="page-auth">
      <main className="auth-layout">
        <aside className="auth-story">
          <p className="eyebrow">TIXIFY ADMIN</p>
          <h1>
            Manage your <span>movie workspace.</span>
          </h1>
          <p>
            Sign in with your Super Admin account to review theatre partners and manage the Tixify
            catalogue.
          </p>
          <div className="auth-perks">
            <span>Review partner applications</span>
            <span>Manage the movie catalogue</span>
            <span>Oversee platform activity</span>
          </div>
        </aside>

        <section className="card auth-card">
          <div className="card-body" style={{ padding: '2rem' }}>
            <h2 style={{ textAlign: 'center', marginBottom: '1.5rem', color: 'var(--white)' }}>
              Super Admin sign in
            </h2>
            <form id="admin-login-form" onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="admin-email">Admin email</label>
                <input
                  type="email"
                  id="admin-email"
                  placeholder="admin@example.com"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="admin-password">Password</label>
                <input
                  type="password"
                  id="admin-password"
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              <button
                type="submit"
                className="btn btn-primary btn-block"
                style={{ marginTop: '.5rem' }}
              >
                Sign in to Super Admin
              </button>
            </form>
            <p
              style={{
                textAlign: 'center',
                marginTop: '1rem',
                color: 'var(--text-muted)',
                fontSize: '.9rem',
              }}
            >
              Customer?{' '}
              <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>
                Use customer login
              </Link>
            </p>
            <p
              id="admin-setup-option"
              hidden={!setupAvailable}
              style={{
                textAlign: 'center',
                marginTop: '.75rem',
                color: 'var(--text-muted)',
                fontSize: '.9rem',
              }}
            >
              No admin account yet?{' '}
              <Link to="/admin-register" style={{ color: 'var(--primary)', fontWeight: 600 }}>
                Set up the first admin
              </Link>
            </p>
          </div>
        </section>
      </main>
    </Layout>
  );
}
