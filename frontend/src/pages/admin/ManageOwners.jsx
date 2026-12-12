import { useEffect, useState } from 'react';
import { CheckCircle, LoaderCircle, XCircle } from 'lucide-react';
import { api } from '../../api/client.js';
import Navbar from '../../components/Navbar.jsx';

/** Super Admin page to approve or reject Theatre Owner accounts. */
export default function ManageOwners() {
  const [owners, setOwners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadOwners() {
    setLoading(true);
    setError('');
    try {
      const data = await api.getOwners();
      setOwners(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadOwners(); }, []);

  async function handleApprove(id) {
    try {
      await api.approveOwner(id);
      await loadOwners();
    } catch (e) {
      setError(e.message);
    }
  }

  async function handleReject(id) {
    try {
      await api.rejectOwner(id);
      await loadOwners();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <div className="app-shell">
      <Navbar />
      <main className="section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">SUPER ADMIN · OWNERS</span>
            <h2>Manage theatre owners<span className="accent">.</span></h2>
            <p>Approve pending theatre registrations so owners can log in and manage shows.</p>
          </div>
        </div>
        {error && <div className="alert"><b>Error</b><span>{error}</span></div>}
        {loading ? (
          <div className="loading"><LoaderCircle className="spin" /> Loading theatre owners…</div>
        ) : owners.length ? (
          <div className="show-card-grid">
            {owners.map((o) => {
              const statusClass = (o.approvalStatus || 'PENDING').toLowerCase() === 'approved' ? 'low'
                : (o.approvalStatus || '').toLowerCase() === 'rejected' ? 'high' : 'medium';
              return (
                <article className="show-card" key={o.id}>
                  <div className="show-card-top">
                    <div>
                      <div className="show-card-time" style={{ fontSize: 16 }}>{o.name}</div>
                      <div className="show-card-date">{o.email}</div>
                    </div>
                    <span className={`crowd-badge ${statusClass}`}>{o.approvalStatus}</span>
                  </div>
                  <p className="show-card-venue">
                    {Array.isArray(o.theaters) && o.theaters.length ? o.theaters.join(', ') : 'No theatre linked'}
                    {o.phone && <small>Phone: {o.phone}</small>}
                  </p>
                  <div className="show-card-actions">
                    <button type="button" className="primary-btn" onClick={() => handleApprove(o.id)}>
                      <CheckCircle size={14} /> Approve
                    </button>
                    <button type="button" className="text-btn" onClick={() => handleReject(o.id)}>
                      <XCircle size={14} /> Reject
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <p className="muted">No theatre owners registered yet.</p>
        )}
      </main>
    </div>
  );
}
