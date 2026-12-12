import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../api/client.js';
import Navbar from '../../components/Navbar.jsx';

/** Theatre Owner login page. */
export default function OwnerLoginPage() {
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
      const owner = await api.ownerLogin({ email, password });
      localStorage.setItem('tixify-owner', JSON.stringify(owner || { email }));
      navigate('/owner/dashboard');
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
            <span className="eyebrow">THEATRE OWNER PORTAL</span>
            <h2>Owner sign in<span className="accent">.</span></h2>
            <p>Manage your theatre, screens, shows, and view bookings.</p>
          </div>
          <form className="account-form" onSubmit={handleLogin}>
            <label>
              Owner Email
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="owner@theatre.com" />
            </label>
            <label>
              Password
              <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" />
            </label>
            <button disabled={busy} className="primary-btn">
              {busy ? 'Signing in…' : 'Sign in'} <ArrowRight size={16} />
            </button>
            <Link className="text-btn" to="/owner/register">New partner? Register your theatre</Link>
            {notice && <span className="form-note">{notice}</span>}
          </form>
        </section>
      </main>
    </div>
  );
}
