import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api/client.js';
import Navbar from '../../components/Navbar.jsx';

/** Admin login page. */
export default function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const navigate = useNavigate();

  async function handleLogin(e) {
    e.preventDefault();
    setBusy(true);
    setNotice('');
    try {
      const admin = await api.adminLogin({ email, password });
      localStorage.setItem('tixify-admin', JSON.stringify(admin || { email }));
      navigate('/admin/dashboard');
    } catch (err) {
      setNotice(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="app-shell">
      <Navbar />
      <main className="section">
        <section className="account">
          <div>
            <span className="eyebrow">ADMIN PORTAL</span>
            <h2>Admin sign in<span className="accent">.</span></h2>
            <p>Manage users, movies, and theatres across Tixify.</p>
          </div>
          <form className="account-form" onSubmit={handleLogin}>
            <label>
              Admin Email
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@tixify.com" />
            </label>
            <label>
              Password
              <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" />
            </label>
            <button disabled={busy} className="primary-btn">
              {busy ? 'Signing in…' : 'Sign in'} <ArrowRight size={16} />
            </button>
            {notice && <span className="form-note">{notice}</span>}
          </form>
        </section>
      </main>
    </div>
  );
}
