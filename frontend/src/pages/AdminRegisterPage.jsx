import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserAPI } from '../api';
import { Layout } from '../components';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function AdminRegisterPage() {
  const navigate = useNavigate();
  const { loginPortal } = useAuth();
  const { showToast } = useToast();

  const [setupAvailable, setSetupAvailable] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  useEffect(() => {
    UserAPI.isAdminSetupAvailable()
      .then((available) => setSetupAvailable(Boolean(available)))
      .catch((error) =>
        showToast(error.message || 'Could not check admin setup status.', 'error')
      );
  }, [showToast]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (password !== confirmPassword) {
      showToast('Passwords do not match.', 'error');
      return;
    }

    const account = {
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      password,
    };

    try {
      await UserAPI.registerFirstAdmin(account);
      const admin = await UserAPI.portalLogin({
        email: account.email,
        password: account.password,
      });
      loginPortal(admin);
      navigate('/super-admin', { replace: true });
    } catch (error) {
      showToast(error.message || 'Could not create the admin account.', 'error');
    }
  };

  return (
    <Layout bodyClass="page-auth">
      <main className="auth-layout">
        <aside className="auth-story">
          <p className="eyebrow">FIRST-TIME SETUP</p>
          <h1>
            Create your <span>admin account.</span>
          </h1>
          <p>
            This setup is available only until the first admin account is created. If you already
            have a Tixify account, use its email and current password to make it the first admin.
          </p>
          <div className="auth-perks">
            <span>Manage movies and posters</span>
            <span>Organize theaters and screens</span>
            <span>Publish showtimes</span>
          </div>
        </aside>

        <section className="card auth-card">
          <div className="card-body" style={{ padding: '2rem' }}>
            <h2 style={{ textAlign: 'center', marginBottom: '1.5rem', color: 'var(--white)' }}>
              Create Admin Account
            </h2>

            {!setupAvailable ? (
              <p
                id="admin-setup-unavailable"
                style={{ color: 'var(--text-muted)', textAlign: 'center' }}
              >
                An admin account is already set up.{' '}
                <Link to="/admin-login" style={{ color: 'var(--primary)', fontWeight: 600 }}>
                  Go to Admin Login
                </Link>
              </p>
            ) : (
              <form id="admin-register-form" onSubmit={handleSubmit}>
                <div className="form-group">
                  <label htmlFor="admin-name">Full name</label>
                  <input
                    type="text"
                    id="admin-name"
                    placeholder="Your name"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="admin-email">Email</label>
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
                  <label htmlFor="admin-phone">Phone</label>
                  <input
                    type="tel"
                    id="admin-phone"
                    placeholder="9876543210"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="admin-password">Password</label>
                  <input
                    type="password"
                    id="admin-password"
                    placeholder="Create a password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="admin-password-confirm">Confirm password</label>
                  <input
                    type="password"
                    id="admin-password-confirm"
                    placeholder="Enter the password again"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="btn btn-primary btn-block"
                  style={{ marginTop: '.5rem' }}
                >
                  Create Admin Account
                </button>
              </form>
            )}

            <p
              style={{
                textAlign: 'center',
                marginTop: '1rem',
                color: 'var(--text-muted)',
                fontSize: '.9rem',
              }}
            >
              Already have an admin account?{' '}
              <Link to="/admin-login" style={{ color: 'var(--primary)', fontWeight: 600 }}>
                Admin Login
              </Link>
            </p>
          </div>
        </section>
      </main>
    </Layout>
  );
}
