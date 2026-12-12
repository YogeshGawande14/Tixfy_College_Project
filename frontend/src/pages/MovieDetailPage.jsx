import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Building2, CalendarDays, Clock, LoaderCircle, MapPin, Star, Users } from 'lucide-react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import Navbar from '../components/Navbar.jsx';

const sampleArt = [
  'photo-1489599849927-2ee91cede3ba',
  'photo-1440404653325-ab127d49abc1',
  'photo-1517604931442-7e0c8ed2963c',
  'photo-1478720568477-152d9b164e26',
];

const posterFor = (movie, id) =>
  movie?.posterUrl ||
  `https://images.unsplash.com/${sampleArt[Number(id || 0) % sampleArt.length]}?auto=format&fit=crop&w=900&q=80`;

/** Movie detail page with improved City -> Theatre -> Show selection, CrowdSense, and Alternative Shows. */
export default function MovieDetailPage() {
  const { id } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();

  const [movie, setMovie] = useState(state?.movie || null);
  const [cities, setCities] = useState([]);
  const [selectedCityId, setSelectedCityId] = useState('');
  const [theaters, setTheaters] = useState([]);
  const [selectedTheaterId, setSelectedTheaterId] = useState('');
  const [shows, setShows] = useState([]);
  const [crowdMap, setCrowdMap] = useState({});
  const [alternatives, setAlternatives] = useState([]);
  const [altForShowId, setAltForShowId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      movie ? Promise.resolve(movie) : api.movie(id),
      api.cities(),
      api.showsForMovie(id),
    ])
      .then(async ([m, cityList, showList]) => {
        setMovie(m);
        setCities(Array.isArray(cityList) ? cityList : []);
        const validShows = Array.isArray(showList) ? showList : [];
        setShows(validShows);

        const entries = await Promise.all(
          validShows.map((s) =>
            api.crowdSense(s.id).then((c) => [s.id, c]).catch(() => [s.id, null]),
          ),
        );
        setCrowdMap(Object.fromEntries(entries));
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleCityChange(cityId) {
    setSelectedCityId(String(cityId));
    setSelectedTheaterId('');
    setTheaters([]);
    if (!cityId) return;
    try {
      const list = await api.theatersForCity(cityId);
      setTheaters(Array.isArray(list) ? list : []);
    } catch (e) {
      setError(e.message);
    }
  }

  async function showAlternatives(showId) {
    setAltForShowId(showId);
    try {
      const list = await api.alternativeShows(showId);
      setAlternatives(Array.isArray(list) ? list : []);
    } catch (e) {
      setError(e.message);
    }
  }

  const filteredShows = shows.filter((s) => {
    const cityId = s.screen?.theater?.city?.id;
    const theaterId = s.screen?.theater?.id || s.theaterId;
    if (selectedCityId && String(cityId ?? '') !== String(selectedCityId)) return false;
    if (selectedTheaterId && String(theaterId ?? '') !== String(selectedTheaterId)) return false;
    return true;
  });

  const activeCity = cities.find((c) => String(c.id || c.cityId) === String(selectedCityId));

  return (
    <div className="app-shell">
      <Navbar cityLabel={activeCity?.name || 'Your city'} />
      <main className="section">
        <Link className="back-link" to="/"><ArrowLeft size={14} /> Back to movies</Link>

        {loading ? (
          <div className="loading"><LoaderCircle className="spin" /> Loading movie details…</div>
        ) : (
          <>
            <section className="movie-hero">
              <img className="movie-hero-poster" src={posterFor(movie, id)} alt={`${movie?.title || 'Movie'} poster`} />
              <div className="movie-hero-info">
                <span className="eyebrow">NOW SHOWING</span>
                <h2>{movie?.title || `Movie #${id}`}</h2>
                <div className="meta-pills">
                  <span className="meta-pill gold"><Star size={12} /> {movie?.rating ?? 'NEW'}</span>
                  <span className="meta-pill">{movie?.genre || 'Movie'}</span>
                  <span className="meta-pill">{movie?.language || 'Various'}</span>
                  <span className="meta-pill"><Clock size={12} /> {movie?.durationMinutes ? `${movie.durationMinutes} min` : 'Tixify'}</span>
                </div>
                {movie?.description && <p className="movie-desc">{movie.description}</p>}
              </div>
            </section>

            {error && <div className="alert"><b>Notice</b><span>{error}</span></div>}

            <section className="filter-panel">
              <div>
                <p className="filter-step-title"><MapPin size={13} /> Step 1 · Select City</p>
                <div className="chip-row">
                  <button
                    type="button"
                    className={`select-chip ${selectedCityId === '' ? 'active' : ''}`}
                    onClick={() => handleCityChange('')}
                  >
                    All Cities
                  </button>
                  {cities.map((c) => {
                    const cid = String(c.id || c.cityId);
                    return (
                      <button
                        type="button"
                        key={cid}
                        className={`select-chip ${selectedCityId === cid ? 'active' : ''}`}
                        onClick={() => handleCityChange(cid)}
                      >
                        <MapPin size={13} /> {c.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {selectedCityId && (
                <div>
                  <p className="filter-step-title"><Building2 size={13} /> Step 2 · Select Theatre</p>
                  {theaters.length ? (
                    <div className="theatre-grid">
                      <button
                        type="button"
                        className={`theatre-card ${selectedTheaterId === '' ? 'active' : ''}`}
                        onClick={() => setSelectedTheaterId('')}
                      >
                        <b>All Theatres in {activeCity?.name}</b>
                        <span>Show all available timings</span>
                      </button>
                      {theaters.map((t) => {
                        const tid = String(t.id || t.theaterId);
                        return (
                          <button
                            type="button"
                            key={tid}
                            className={`theatre-card ${selectedTheaterId === tid ? 'active' : ''}`}
                            onClick={() => setSelectedTheaterId(tid)}
                          >
                            <b>{t.name}</b>
                            <span>{t.address || 'Cinema location'}</span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="muted">No theatres listed in this city yet.</p>
                  )}
                </div>
              )}
            </section>

            <div>
              <p className="filter-step-title"><CalendarDays size={13} /> Step 3 · Choose a Showtime ({filteredShows.length})</p>
              {filteredShows.length ? (
                <div className="show-card-grid">
                  {filteredShows.map((s) => {
                    const crowd = crowdMap[s.id];
                    const levelClass = (crowd?.level || 'LOW').toLowerCase();
                    const theaterName = s.screen?.theater?.name || 'Cinema';
                    const cityName = s.screen?.theater?.city?.name || '';
                    const screenName = s.screen?.name || '';
                    return (
                      <article className="show-card" key={s.id}>
                        <div className="show-card-top">
                          <div>
                            <div className="show-card-time">{(s.startTime || 'TBA').slice(0, 5)}</div>
                            <div className="show-card-date"><CalendarDays size={12} /> {s.showDate || 'Date TBA'}</div>
                          </div>
                          <div className="show-card-price">₹{s.ticketPrice ?? '—'}</div>
                        </div>

                        <p className="show-card-venue">
                          {theaterName}
                          <small>{[screenName, cityName].filter(Boolean).join(' · ')}</small>
                        </p>

                        {crowd && (
                          <div>
                            <span className={`crowd-badge ${levelClass}`}>
                              <Users size={12} /> CrowdSense: {crowd.level} ({crowd.occupancyPercent}%)
                            </span>
                            <div className="crowd-bar" style={{ marginTop: 6 }}>
                              <div className={`crowd-fill ${levelClass}`} style={{ width: `${Math.max(crowd.occupancyPercent, 4)}%` }} />
                            </div>
                          </div>
                        )}

                        <div className="show-card-actions">
                          <button
                            type="button"
                            className="primary-btn"
                            onClick={() => navigate(`/shows/${s.id}/seats`, { state: { movie, show: s } })}
                          >
                            Select seats <ArrowRight size={14} />
                          </button>
                          <button type="button" className="text-btn" onClick={() => showAlternatives(s.id)}>
                            Alternatives
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="empty">
                  <CalendarDays size={24} />
                  <b>No showtimes for this filter</b>
                  <span>Try selecting "All Cities" or another theatre.</span>
                </div>
              )}
            </div>

            {altForShowId && (
              <div style={{ marginTop: 38 }}>
                <p className="filter-step-title">Alternative Shows Available</p>
                {alternatives.length ? (
                  <div className="show-card-grid">
                    {alternatives.map((alt) => {
                      const levelClass = (alt.level || 'LOW').toLowerCase();
                      return (
                        <article className="show-card" key={alt.showId}>
                          <div className="show-card-top">
                            <div>
                              <div className="show-card-time">{(alt.startTime || 'TBA').slice(0, 5)}</div>
                              <div className="show-card-date"><CalendarDays size={12} /> {alt.showDate}</div>
                            </div>
                            <div className="show-card-price">₹{alt.ticketPrice}</div>
                          </div>
                          <p className="show-card-venue">
                            {alt.theaterName}
                            <small>{alt.cityName} · {alt.availableSeats} seats left</small>
                          </p>
                          <span className={`crowd-badge ${levelClass}`}>
                            <Users size={12} /> {alt.level} ({alt.occupancyPercent}%)
                          </span>
                          <div className="show-card-actions">
                            <button
                              type="button"
                              className="primary-btn"
                              onClick={() => navigate(`/shows/${alt.showId}/seats`, { state: { movie, show: { id: alt.showId, showDate: alt.showDate, startTime: alt.startTime } } })}
                            >
                              Select seats <ArrowRight size={14} />
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <p className="muted">No other shows with open seats found for this movie.</p>
                )}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
