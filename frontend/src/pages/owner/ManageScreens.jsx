import { useState } from 'react';
import { Plus } from 'lucide-react';
import { api } from '../../api/client.js';
import Navbar from '../../components/Navbar.jsx';

/** Theatre Owner page to add screens and seat counts for their theatre. */
export default function ManageScreens() {
  const [name, setName] = useState('');
  const [totalSeats, setTotalSeats] = useState('');
  const [theaterId, setTheaterId] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleAdd(e) {
    e.preventDefault();
    setBusy(true);
    setNotice('');
    try {
      await api.addScreen({
        name,
        totalSeats: Number(totalSeats),
        theaterId: Number(theaterId),
      });
      setName('');
      setTotalSeats('');
      setTheaterId('');
      setNotice('Screen added successfully.');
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
            <span className="eyebrow">OWNER · SCREENS</span>
            <h2>Manage screens<span className="accent">.</span></h2>
            <p>Add a new screen and set its total seat capacity.</p>
          </div>
        </div>

        <form className="account-form" onSubmit={handleAdd}>
          <label>
            Screen Name
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Screen 1" />
          </label>
          <label>
            Total Seats
            <input type="number" required value={totalSeats} onChange={(e) => setTotalSeats(e.target.value)} placeholder="100" />
          </label>
          <label>
            Theatre ID
            <input type="number" required value={theaterId} onChange={(e) => setTheaterId(e.target.value)} placeholder="1" />
          </label>
          <button disabled={busy} className="primary-btn">
            <Plus size={16} /> {busy ? 'Saving…' : 'Add screen'}
          </button>
          {notice && <span className="form-note">{notice}</span>}
        </form>
      </main>
    </div>
  );
}
