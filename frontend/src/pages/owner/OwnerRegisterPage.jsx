import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client.js';
import Navbar from '../../components/Navbar.jsx';

/** Theatre Owner registration page (requires Super Admin approval before login). */
export default function OwnerRegisterPage() {
  const [cities, setCities] = useState([]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [theaterName, setTheaterName] = useState('');
  const [theaterAddress, setTheaterAddress] = useState('');
  const [cityId, setCityId] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    api.cities().then((data) => setCities(Array.isArray(data) ? data : [])).catch(() => {});
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setNotice('');
    try {
      const res = await api.ownerRegister({
        name,
        email,
        password,
        phone,
        theaterName,
        theaterAddress,
        cityId: Number(cityId),
      });
      setNotice(res?.message || 'Registration submitted! Waiting for Super Admin approval.');
      setName(''); setEmail(''); setPassword(''); setPhone('');
      setTheaterName(''); setTheaterAddress(''); setCityId('');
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
            <span className="eyebrow">PARTNER WITH TIXIFY</span>
            <h2>Register your theatre<span className="accent">.</span></h2>
            <p>Submit your theatre details. A Super Admin will review and approve your login before you can manage screens and shows.</p>
          </div>
          <form className="account-form" onSubmit={handleSubmit}>
            <label>Owner Name<input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name" /></label>
            <label>Email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="owner@theatre.com" /></label>
            <label>Password<input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Create a password" /></label>
            <label>Phone<input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone number" /></label>
            <label>Theatre Name<input required value={theaterName} onChange={(e) => setTheaterName(e.target.value)} placeholder="e.g. City Pride Kothrud" /></label>
            <label>Theatre Address<input required value={theaterAddress} onChange={(e) => setTheaterAddress(e.target.value)} placeholder="Full address" /></label>
            <label>
              City
              <select required value={cityId} onChange={(e) => setCityId(e.target.value)}>
                <option value="">Select city</option>
                {cities.map((c) => (
                  <option key={c.id || c.cityId} value={c.id || c.cityId}>{c.name}</option>
                ))}
              </select>
            </label>
            <button disabled={busy} className="primary-btn">
              {busy ? 'Submitting…' : 'Submit for approval'} <ArrowRight size={16} />
            </button>
            <Link className="text-btn" to="/owner/login">Already approved? Owner sign in</Link>
            {notice && <span className="form-note">{notice}</span>}
          </form>
        </section>
      </main>
    </div>
  );
}
