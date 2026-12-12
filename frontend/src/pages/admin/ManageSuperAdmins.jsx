import { useState } from 'react';
import { ShieldPlus } from 'lucide-react';
import { api } from '../../api/client.js';
import Navbar from '../../components/Navbar.jsx';

/** Super Admin page to add another Super Admin account. */
export default function ManageSuperAdmins() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  async function handleAdd(e) {
    e.preventDefault();
    setBusy(true);
    setNotice('');
    try {
      const created = await api.addSuperAdmin({ name, email, password, phone });
      setNotice(`Super Admin created: ${created.email}`);
      setName(''); setEmail(''); setPassword(''); setPhone('');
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
        <div className="section-heading">
          <div>
            <span className="eyebrow">SUPER ADMIN · ACCESS</span>
            <h2>Add another Super Admin<span className="accent">.</span></h2>
            <p>Create a new Super Admin login with full platform management access.</p>
          </div>
        </div>
        <form className="account-form" onSubmit={handleAdd}>
          <label>Name<input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" /></label>
          <label>Email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="superadmin@tixify.com" /></label>
          <label>Password<input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Create a strong password" /></label>
          <label>Phone<input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone number" /></label>
          <button disabled={busy} className="primary-btn">
            <ShieldPlus size={16} /> {busy ? 'Adding…' : 'Add Super Admin'}
          </button>
          {notice && <span className="form-note">{notice}</span>}
        </form>
      </main>
    </div>
  );
}
