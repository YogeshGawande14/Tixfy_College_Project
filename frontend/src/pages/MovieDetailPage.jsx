import { useEffect, useState } from 'react';
import { CalendarDays, LoaderCircle, MapPin, Users } from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import Navbar from '../components/Navbar.jsx';

/** Movie detail page with City -> Theatre -> Show selection, CrowdSense, and Alternative Shows. */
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
    setSelectedCityId(cityId);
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
    try {
      const list = await api.alternativeShows(showId);
      setAlternatives(Array.isArray(list) ? list : []);
    } catch (e) {
      setError(e.message);
    }
  }

  const filteredShows = selectedTheaterId
    ? shows.filter((s) => String(s.theaterId || s.screen?.theater?.id || '') === String(selectedTheaterId))
    : shows;

  return (
    <div className="app-shell">
      <Navbar />
      <main className="section">
        {loading ? (
          <div className="loading"><LoaderCircle className="spin" /> Loading movie details…</div>
        ) : (
          <>
            <span className="eyebrow">MOVIE DETAILS</span>
            <h2>{movie?.title || `Movie #${id}`}</h2>
            <p className="modal-sub">
              {movie?.genre || 'Movie'} <i>·</i> {movie?.language || 'Various'} <i>·</i>{' '}
              {movie?.durationMinutes ? `${movie.durationMinutes} min` : 'Tixify'}
            </p>
            {movie?.description && <p className="muted">{movie.description}</p>}

            {error && <div className="alert"><b>Error</b><span>{error}</span></div>}

            <div className="account-form">
              <label>
                <MapPin size={14} /> 1. Select City
                <select value={selectedCityId} onChange={(e) => handleCityChange(e.target.value)}>
                  <option value="">All cities</option>
                  {cities.map((c) => (
                    <option key={c.id || c.cityId} value={c.id || c.cityId}>
                      {c.name}{c.state ? `, ${c.state}` : ''}
                    </option>
                  ))}
                </select>
              </label>

              {selectedCityId && (
                <label>
                  2. Select Theatre
                  <select value={selectedTheaterId} onChange={(e) => setSelectedTheaterId(e.target.value)}>
                    <option value="">All theatres in city</option>
                    {theaters.map((t) => (
                      <option key={t.id || t.theaterId} value={t.id || t.theaterId}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>

            <h3>3. Choose a showtime</h3>
            {filteredShows.length ? (
              <div className="show-list">
                {filteredShows.map((s) => {
                  const crowd = crowdMap[s.id];
                  return (
                    <div key={s.id}>
                      <button
                        className="show-chip"
                        onClick={() => navigate(`/shows/${s.id}/seats`, { state: { movie, show: s } })}
                      >
                        <CalendarDays size={15} />
                        <span>
                          {s.showDate || 'Date TBA'}<b>{s.startTime || 'Time TBA'}</b>
                          {crowd && (
                            <small>
                              <Users size={12} /> CrowdSense: {crowd.level} ({crowd.occupancyPercent}%)
                            </small>
                          )}
                        </span>
                      </button>
                      <button type="button" className="text-btn" onClick={() => showAlternatives(s.id)}>
                        Find alternatives
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="muted">No showtimes available for this selection.</p>
            )}

            {alternatives.length > 0 && (
              <div className="section">
                <h3>Alternative Shows Available</h3>
                <div className="movie-grid">
                  {alternatives.map((alt) => (
                    <article className="movie-card" key={alt.showId}>
                      <div className="movie-info">
                        <h3>{alt.theaterName}</h3>
                        <span>{alt.cityName} · {alt.showDate} · {alt.startTime}</span>
                        <p className="muted">
                          ₹{alt.ticketPrice} · {alt.availableSeats} seats left · Crowd: {alt.level} ({alt.occupancyPercent}%)
                        </p>
                        <button
                          className="primary-btn"
                          onClick={() => navigate(`/shows/${alt.showId}/seats`, { state: { movie, show: { id: alt.showId, showDate: alt.showDate, startTime: alt.startTime } } })}
                        >
                          Select seats
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
