import { useEffect, useState } from 'react';
import { CalendarDays, LoaderCircle, MapPin } from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import Navbar from '../components/Navbar.jsx';

/** Movie detail page with City -> Theatre -> Show selection flow (Task011). */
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      movie ? Promise.resolve(movie) : api.movie(id),
      api.cities(),
      api.showsForMovie(id),
    ])
      .then(([m, cityList, showList]) => {
        setMovie(m);
        setCities(Array.isArray(cityList) ? cityList : []);
        setShows(Array.isArray(showList) ? showList : []);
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
                {filteredShows.map((s) => (
                  <button
                    key={s.id}
                    className="show-chip"
                    onClick={() => navigate(`/shows/${s.id}/seats`, { state: { movie, show: s } })}
                  >
                    <CalendarDays size={15} />
                    <span>{s.showDate || 'Date TBA'}<b>{s.startTime || 'Time TBA'}</b></span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="muted">No showtimes available for this selection.</p>
            )}
          </>
        )}
      </main>
    </div>
  );
}
