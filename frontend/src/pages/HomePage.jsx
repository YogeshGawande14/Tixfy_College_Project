import { useEffect, useState } from 'react';
import { ArrowRight, CalendarDays, Clapperboard, Film, LoaderCircle, Search, ShieldCheck, Ticket } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api, API_BASE_URL } from '../api/client.js';
import MovieCard from '../components/MovieCard.jsx';
import Navbar from '../components/Navbar.jsx';

/** Customer home page: hero banner, movie search, and movie grid. */
export default function HomePage() {
  const [movies, setMovies] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  async function loadMovies(search = '') {
    setLoading(true);
    setError('');
    try {
      const data = search.trim() ? await api.searchMovies(search.trim()) : await api.movies();
      setMovies(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadMovies(); }, []);

  return (
    <div className="app-shell">
      <Navbar />
      <main id="top">
        <section className="hero">
          <div className="hero-content">
            <span className="eyebrow"><span className="live-dot" /> YOUR NEXT GREAT NIGHT OUT</span>
            <h1>The big screen<br />is calling<span className="accent">.</span></h1>
            <p>Find your movie. Pick your seats. Make a night of it.</p>
            <a className="primary-btn" href="#movies">Explore movies <ArrowRight size={17} /></a>
            <div className="hero-note"><ShieldCheck size={15} /> Simple booking, straight from the source</div>
          </div>
          <div className="hero-art">
            <div className="halo" />
            <img src="https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1200&q=85" alt="Cinema seats and movie screen" />
            <div className="hero-caption"><span>THE MAGIC OF</span><b>movie night</b></div>
            <div className="floating-ticket"><Ticket size={17} /><span>YOUR SEAT<br /><b>IS WAITING</b></span></div>
          </div>
        </section>

        <section id="movies" className="section movies-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">CURATED FOR YOU</span>
              <h2>Now showing<span className="accent">.</span></h2>
              <p>Pick a story. We’ll find you a seat.</p>
            </div>
            <form className="search" onSubmit={(e) => { e.preventDefault(); loadMovies(query); }}>
              <Search size={17} />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search movies" />
              <button aria-label="Search"><ArrowRight size={17} /></button>
            </form>
          </div>

          {error && <div className="alert"><b>Can’t load the movie list.</b><span>{error}</span><small>API: {API_BASE_URL}</small></div>}
          {loading ? (
            <div className="loading"><LoaderCircle className="spin" /> Connecting to Tixify…</div>
          ) : movies.length ? (
            <div className="movie-grid">
              {movies.map((movie, index) => (
                <MovieCard
                  key={movie.id}
                  movie={movie}
                  index={index}
                  onSelect={(m) => navigate(`/movies/${m.id}`, { state: { movie: m } })}
                />
              ))}
            </div>
          ) : (
            !error && (
              <div className="empty">
                <Film size={24} />
                <b>No movies found</b>
                <span>Try another title or check back soon.</span>
              </div>
            )
          )}
        </section>

        <section id="how" className="steps">
          <div className="steps-heading">
            <span className="eyebrow">YOUR NIGHT, SORTED</span>
            <h2>Three steps to<br />the opening scene.</h2>
          </div>
          <div className="step"><span>01</span><Clapperboard /><h3>Find your film</h3><p>Browse what’s on and choose your next favorite.</p></div>
          <div className="step"><span>02</span><CalendarDays /><h3>Pick city & show</h3><p>Select your city, theatre, and showtime.</p></div>
          <div className="step"><span>03</span><Ticket /><h3>Take your seat</h3><p>Select seats and confirm your booking.</p></div>
        </section>
      </main>
    </div>
  );
}
