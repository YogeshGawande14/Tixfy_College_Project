import { useEffect, useState } from 'react';
import { LoaderCircle, Plus, Trash2 } from 'lucide-react';
import { api } from '../../api/client.js';
import Navbar from '../../components/Navbar.jsx';

/** Admin page to add and remove movies. */
export default function ManageMovies() {
  const [movies, setMovies] = useState([]);
  const [title, setTitle] = useState('');
  const [genre, setGenre] = useState('');
  const [language, setLanguage] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadMovies() {
    setLoading(true);
    setError('');
    try {
      const data = await api.movies();
      setMovies(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadMovies(); }, []);

  async function handleAdd(e) {
    e.preventDefault();
    setError('');
    try {
      await api.addMovie({ title, genre, language, durationMinutes: Number(durationMinutes) || 120 });
      setTitle(''); setGenre(''); setLanguage(''); setDurationMinutes('');
      await loadMovies();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    try {
      await api.deleteMovie(id);
      setMovies((prev) => prev.filter((m) => (m.id || m.movieId) !== id));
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
            <span className="eyebrow">ADMIN · MOVIES</span>
            <h2>Manage movies<span className="accent">.</span></h2>
          </div>
        </div>

        <form className="account-form" onSubmit={handleAdd}>
          <label>Title<input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Movie title" /></label>
          <label>Genre<input required value={genre} onChange={(e) => setGenre(e.target.value)} placeholder="Action, Drama..." /></label>
          <label>Language<input required value={language} onChange={(e) => setLanguage(e.target.value)} placeholder="English, Hindi..." /></label>
          <label>Duration (min)<input type="number" value={durationMinutes} onChange={(e) => setDurationMinutes(e.target.value)} placeholder="140" /></label>
          <button className="primary-btn"><Plus size={16} /> Add movie</button>
        </form>

        {error && <div className="alert"><b>Error</b><span>{error}</span></div>}
        {loading ? (
          <div className="loading"><LoaderCircle className="spin" /> Loading movies…</div>
        ) : (
          <div className="movie-grid">
            {movies.map((m) => {
              const id = m.id || m.movieId;
              return (
                <article className="movie-card" key={id}>
                  <div className="movie-info">
                    <h3>{m.title}</h3>
                    <span>{m.genre || 'Movie'} <i>·</i> {m.language || 'Various'}</span>
                    <button type="button" className="text-btn" onClick={() => handleDelete(id)}>
                      <Trash2 size={14} /> Delete movie
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
