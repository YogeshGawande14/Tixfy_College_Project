import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client.js';
import Navbar from '../components/Navbar.jsx';

/** Customer login and registration page. */
export default function LoginPage() {
  const [registerMode, setRegisterMode] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setNotice('');
    try {
      if (registerMode) {
        const user = await api.register({ name, email, password, phone });
        const newId = user?.id ?? user?.userId;
        if (newId) {
          localStorage.setItem('tixify-user-id', String(newId));
          if (user?.name) localStorage.setItem('tixify-user-name', user.name);
          if (user?.role) localStorage.setItem('tixify-user-role', user.role);
          navigate('/');
        } else {
          setRegisterMode(false);
          setNotice('Account created. Sign in to continue.');
        }
        return;
      }
      const user = await api.login({ email, password });
      const id = user?.id ?? user?.userId;
      if (!id) throw new Error('Login worked, but no user ID was returned.');
      localStorage.setItem('tixify-user-id', String(id));
      if (user?.name) localStorage.setItem('tixify-user-name', user.name);
      if (user?.role) localStorage.setItem('tixify-user-role', user.role);
      navigate('/');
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
            <span className="eyebrow">READY WHEN YOU ARE</span>
            <h2>Make it a<br /><em>movie night.</em></h2>
            <p>{registerMode ? 'Create a Tixify account to book tickets.' : 'Sign in with your Tixify account to book tickets.'}</p>
          </div>
          <form className="account-form" onSubmit={handleSubmit}>
            {registerMode && (
              <>
                <label>Name<input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" /></label>
                <label>Phone<input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone number" /></label>
              </>
            )}
            <label>Email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></label>
            <label>Password<input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Your password" /></label>
            <button disabled={busy} className="primary-btn">
              {busy ? 'Please wait…' : registerMode ? 'Create account' : 'Sign in'} <ArrowRight size={16} />
            </button>
            <button type="button" className="text-btn" onClick={() => { setRegisterMode(!registerMode); setNotice(''); }}>
              {registerMode ? 'Already registered? Sign in' : 'New to Tixify? Create an account'}
            </button>
            {notice && <span className="form-note">{notice}</span>}
          </form>
        </section>
      </main>
    </div>
  );
}
