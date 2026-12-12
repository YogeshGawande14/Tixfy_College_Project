import { useEffect, useState } from 'react';
import { MessageSquare, Plus, Send, ThumbsUp, Ticket } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client.js';
import Navbar from '../components/Navbar.jsx';

/** Friends Movie Discussion, Voting, and Group Booking entry page. */
export default function DiscussionsPage() {
  const [discussions, setDiscussions] = useState([]);
  const [movies, setMovies] = useState([]);
  const [selected, setSelected] = useState(null);
  const [title, setTitle] = useState('');
  const [memberNames, setMemberNames] = useState('');
  const [messageText, setMessageText] = useState('');
  const [voteMovieId, setVoteMovieId] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const userId = localStorage.getItem('tixify-user-id') || '';

  async function loadList() {
    try {
      const [dList, mList] = await Promise.all([api.discussions(), api.movies()]);
      setDiscussions(Array.isArray(dList) ? dList : []);
      setMovies(Array.isArray(mList) ? mList : []);
    } catch (e) {
      setError(e.message);
    }
  }

  useEffect(() => { loadList(); }, []);

  async function openDiscussion(id) {
    setError('');
    try {
      setSelected(await api.discussion(id));
    } catch (e) {
      setError(e.message);
    }
  }

  async function handleCreate(e) {
    e.preventDefault();
    if (!userId) { setError('Please sign in first to create a discussion.'); return; }
    setError('');
    try {
      const created = await api.createDiscussion({ title, userId: Number(userId), memberNames });
      setTitle(''); setMemberNames('');
      await loadList();
      await openDiscussion(created.id);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSendMessage(e) {
    e.preventDefault();
    if (!userId || !selected) return;
    try {
      await api.postMessage(selected.id, { userId: Number(userId), content: messageText });
      setMessageText('');
      await openDiscussion(selected.id);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleVote(e) {
    e.preventDefault();
    if (!userId || !selected || !voteMovieId) return;
    try {
      const updated = await api.voteMovie(selected.id, { userId: Number(userId), movieId: Number(voteMovieId) });
      setSelected(updated);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="app-shell">
      <Navbar />
      <main className="section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">FRIENDS & GROUPS</span>
            <h2>Movie discussions<span className="accent">.</span></h2>
            <p>Discuss movies with friends, vote on your favorite, and book together.</p>
          </div>
        </div>

        {error && <div className="alert"><b>Notice</b><span>{error}</span></div>}

        <form className="account-form" onSubmit={handleCreate}>
          <label>Group Title<input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Weekend Movie Plan" /></label>
          <label>Friends (comma-separated)<input value={memberNames} onChange={(e) => setMemberNames(e.target.value)} placeholder="Amit, Priya, Rahul" /></label>
          <button className="primary-btn"><Plus size={16} /> Create discussion</button>
        </form>

        <div className="movie-grid">
          {discussions.map((d) => (
            <article className="movie-card" key={d.id}>
              <div className="movie-info">
                <h3><MessageSquare size={15} /> {d.title}</h3>
                <span>By {d.createdByName}</span>
                {d.memberNames && <p className="muted">Friends: {d.memberNames}</p>}
                <button type="button" className="text-btn" onClick={() => openDiscussion(d.id)}>Open group</button>
              </div>
            </article>
          ))}
        </div>

        {selected && (
          <section className="section">
            <h3>{selected.title}</h3>
            {selected.memberNames && <p className="muted">Members: {selected.memberNames}</p>}

            <form className="account-form" onSubmit={handleVote}>
              <label>
                Vote for a movie
                <select value={voteMovieId} onChange={(e) => setVoteMovieId(e.target.value)}>
                  <option value="">Choose movie</option>
                  {movies.map((m) => (
                    <option key={m.id} value={m.id}>{m.title}</option>
                  ))}
                </select>
              </label>
              <button className="primary-btn"><ThumbsUp size={15} /> Submit vote</button>
            </form>

            {selected.votes?.length > 0 && (
              <div>
                <p><b>Votes:</b> {selected.votes.map((v) => `${v.userName}: ${v.movieTitle}`).join(' · ')}</p>
                {selected.leadingMovieId && (
                  <button
                    className="primary-btn"
                    onClick={() => navigate(`/movies/${selected.leadingMovieId}`)}
                  >
                    <Ticket size={15} /> Proceed to Group Booking
                  </button>
                )}
              </div>
            )}

            <div className="section">
              <h4>Discussion Messages</h4>
              {selected.messages?.length ? (
                selected.messages.map((m) => (
                  <p key={m.id}><b>{m.userName}:</b> {m.content}</p>
                ))
              ) : (
                <p className="muted">No messages yet. Start the conversation!</p>
              )}
              <form className="account-form" onSubmit={handleSendMessage}>
                <label>Message<input required value={messageText} onChange={(e) => setMessageText(e.target.value)} placeholder="I vote for Inception at 6 PM!" /></label>
                <button className="primary-btn"><Send size={15} /> Send</button>
              </form>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
