import { useCallback, useEffect, useState } from 'react';
import { CityAPI, MovieAPI, ScreenAPI, SeatAPI, ShowAPI, TheaterAPI } from '../api';
import { Layout } from '../components';
import { useToast } from '../context/ToastContext';
import { TixifyLanguages } from '../utils/formatters';

function getTodayIso() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export function AdminPage() {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('cities');

  const [cities, setCities] = useState([]);
  const [citiesError, setCitiesError] = useState('');
  const [movies, setMovies] = useState([]);
  const [moviesError, setMoviesError] = useState('');
  const [theaters, setTheaters] = useState([]);
  const [theatersError, setTheatersError] = useState('');
  const [screens, setScreens] = useState([]);
  const [screensError, setScreensError] = useState('');
  const [shows, setShows] = useState([]);
  const [showsError, setShowsError] = useState('');

  // Form states
  const [cityName, setCityName] = useState('');
  const [cityState, setCityState] = useState('');

  const [movieTitle, setMovieTitle] = useState('');
  const [movieGenre, setMovieGenre] = useState('');
  const [movieLanguage, setMovieLanguage] = useState('');
  const [movieDuration, setMovieDuration] = useState('');
  const [movieRating, setMovieRating] = useState('');
  const [movieRelease, setMovieRelease] = useState('');
  const [movieDesc, setMovieDesc] = useState('');
  const [moviePosterUrl, setMoviePosterUrl] = useState('');
  const [posterPreviewState, setPosterPreviewState] = useState('empty'); // 'empty' | 'loaded' | 'error'

  const [theaterName, setTheaterName] = useState('');
  const [theaterAddress, setTheaterAddress] = useState('');
  const [theaterCityId, setTheaterCityId] = useState('');

  const [screenName, setScreenName] = useState('');
  const [screenSeats, setScreenSeats] = useState('');
  const [screenTheaterId, setScreenTheaterId] = useState('');

  const [seatScreenId, setSeatScreenId] = useState('');
  const [seats, setSeats] = useState([]);
  const [seatsError, setSeatsError] = useState('');
  const [seatRow, setSeatRow] = useState('');
  const [seatColFrom, setSeatColFrom] = useState('');
  const [seatColTo, setSeatColTo] = useState('');
  const [seatType, setSeatType] = useState('REGULAR');

  const today = getTodayIso();
  const [showMovieId, setShowMovieId] = useState('');
  const [showScreenId, setShowScreenId] = useState('');
  const [showDate, setShowDate] = useState(today);
  const [showStart, setShowStart] = useState('');
  const [showEnd, setShowEnd] = useState('');
  const [showPrice, setShowPrice] = useState('');

  const loadCities = useCallback(async () => {
    try {
      const data = await CityAPI.getAll();
      setCities(Array.isArray(data) ? data : []);
      setCitiesError('');
    } catch (e) {
      setCitiesError(e.message);
    }
  }, []);

  const loadMovies = useCallback(async () => {
    try {
      const data = await MovieAPI.getAll();
      setMovies(Array.isArray(data) ? data : []);
      setMoviesError('');
    } catch (e) {
      setMoviesError(e.message);
    }
  }, []);

  const loadTheaters = useCallback(async () => {
    try {
      const data = await TheaterAPI.getAll();
      setTheaters(Array.isArray(data) ? data : []);
      setTheatersError('');
    } catch (e) {
      setTheatersError(e.message);
    }
  }, []);

  const loadScreens = useCallback(async () => {
    try {
      const data = await ScreenAPI.getAll();
      setScreens(Array.isArray(data) ? data : []);
      setScreensError('');
    } catch (e) {
      setScreensError(e.message);
    }
  }, []);

  const loadShows = useCallback(async () => {
    try {
      const data = await ShowAPI.getAll();
      setShows(Array.isArray(data) ? data : []);
      setShowsError('');
    } catch (e) {
      setShowsError(e.message);
    }
  }, []);

  const loadSeatsForScreen = useCallback(async (screenId) => {
    if (!screenId) {
      setSeats([]);
      setSeatsError('');
      return;
    }
    try {
      const data = await SeatAPI.getByScreen(screenId);
      setSeats(Array.isArray(data) ? data : []);
      setSeatsError('');
    } catch (e) {
      setSeatsError(e.message);
    }
  }, []);

  useEffect(() => {
    Promise.all([loadCities(), loadMovies(), loadTheaters(), loadScreens(), loadShows()]);
  }, [loadCities, loadMovies, loadTheaters, loadScreens, loadShows]);

  useEffect(() => {
    loadSeatsForScreen(seatScreenId);
  }, [seatScreenId, loadSeatsForScreen]);

  const switchTab = (tab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddCity = async () => {
    if (!cityName.trim()) {
      showToast('Please enter city name', 'error');
      return;
    }
    try {
      await CityAPI.add({ name: cityName.trim(), state: cityState.trim() });
      showToast('City added!', 'success');
      setCityName('');
      setCityState('');
      loadCities();
    } catch (e) {
      showToast(e.message, 'error');
    }
  };

  const handleAddMovie = async () => {
    const data = {
      title: movieTitle.trim(),
      genre: movieGenre.trim(),
      language: movieLanguage.trim(),
      durationMinutes: parseInt(movieDuration, 10) || null,
      rating: parseFloat(movieRating) || null,
      releaseDate: movieRelease || null,
      description: movieDesc.trim(),
      posterUrl: moviePosterUrl.trim() || null,
    };
    if (!data.title) {
      showToast('Please enter movie title', 'error');
      return;
    }
    if (!data.posterUrl) {
      showToast('Add the movie poster image URL to publish this title', 'error');
      return;
    }
    try {
      await MovieAPI.add(data);
      showToast('Movie added!', 'success');
      setMovieTitle('');
      setMovieGenre('');
      setMovieLanguage('');
      setMovieDuration('');
      setMovieRating('');
      setMovieRelease('');
      setMovieDesc('');
      setMoviePosterUrl('');
      setPosterPreviewState('empty');
      loadMovies();
    } catch (e) {
      showToast(e.message, 'error');
    }
  };

  const handleDeleteMovie = async (id) => {
    if (!window.confirm('Delete this movie? Movies with shows cannot be removed.')) return;
    try {
      await MovieAPI.delete(id);
      showToast('Movie deleted', 'success');
      loadMovies();
    } catch (e) {
      showToast(e.message, 'error');
    }
  };

  const handleAddTheater = async () => {
    const data = {
      name: theaterName.trim(),
      address: theaterAddress.trim(),
      cityId: parseInt(theaterCityId, 10),
    };
    if (!data.name || !data.cityId) {
      showToast('Fill theater name and city', 'error');
      return;
    }
    try {
      await TheaterAPI.add(data);
      showToast('Theater added!', 'success');
      setTheaterName('');
      setTheaterAddress('');
      loadTheaters();
    } catch (e) {
      showToast(e.message, 'error');
    }
  };

  const handleAddScreen = async () => {
    const data = {
      name: screenName.trim(),
      totalSeats: parseInt(screenSeats, 10) || null,
      theaterId: parseInt(screenTheaterId, 10),
    };
    if (!data.name || !data.theaterId) {
      showToast('Fill screen name and theater', 'error');
      return;
    }
    try {
      await ScreenAPI.add(data);
      showToast('Screen added!', 'success');
      setScreenName('');
      setScreenSeats('');
      loadScreens();
    } catch (e) {
      showToast(e.message, 'error');
    }
  };

  const handleAddSeats = async () => {
    const screenId = parseInt(seatScreenId, 10);
    const row = seatRow.trim().toUpperCase();
    const from = parseInt(seatColFrom, 10);
    const to = parseInt(seatColTo, 10);

    if (!screenId || !row || !from || !to) {
      showToast('Fill all seat fields', 'error');
      return;
    }
    if (from > to) {
      showToast('From col must be <= To col', 'error');
      return;
    }
    try {
      for (let col = from; col <= to; col++) {
        await SeatAPI.add({
          seatNumber: `${row}${col}`,
          row,
          col,
          seatType,
          screenId,
        });
      }
      showToast(`Added seats ${row}${from} to ${row}${to}!`, 'success');
      loadSeatsForScreen(seatScreenId);
    } catch (e) {
      showToast(e.message, 'error');
    }
  };

  const handleAddShow = async () => {
    const data = {
      movieId: parseInt(showMovieId, 10),
      screenId: parseInt(showScreenId, 10),
      showDate,
      startTime: showStart,
      endTime: showEnd || null,
      ticketPrice: parseFloat(showPrice) || 0,
    };
    if (!data.movieId || !data.screenId || !data.showDate || !data.startTime) {
      showToast('Fill movie, screen, date and start time', 'error');
      return;
    }
    if (data.showDate < today) {
      showToast('Choose today or a future date for this show', 'error');
      return;
    }
    if (data.endTime && data.endTime <= data.startTime) {
      showToast('End time must be after the start time', 'error');
      return;
    }
    if (!Number.isFinite(data.ticketPrice) || data.ticketPrice <= 0) {
      showToast('Enter a ticket price greater than zero', 'error');
      return;
    }
    try {
      await ShowAPI.add(data);
      showToast('Show added!', 'success');
      setShowStart('');
      setShowEnd('');
      setShowPrice('');
      loadShows();
    } catch (e) {
      showToast(e.message, 'error');
    }
  };

  const tabs = [
    ['cities', 'Cities'],
    ['movies', 'Movies'],
    ['theaters', 'Theaters'],
    ['screens', 'Screens'],
    ['seats', 'Seats'],
    ['shows', 'Shows'],
  ];

  return (
    <Layout bodyClass="page-admin">
      <div className="container">
        <div className="admin-intro">
          <div>
            <p className="eyebrow">MANAGE YOUR CATALOG</p>
            <h1 className="section-title">Admin workspace</h1>
            <p>Keep locations, movies, screens, seats and showtimes organized from one place.</p>
          </div>
        </div>

        <div className="tabs">
          {tabs.map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`tab${activeTab === key ? ' active' : ''}`}
              onClick={() => switchTab(key)}
            >
              {label}
            </button>
          ))}
        </div>

        {activeTab === 'cities' && (
          <div id="tab-cities" className="tab-content">
            <div
              style={{
                display: 'flex',
                gap: '1rem',
                marginBottom: '1.5rem',
                flexWrap: 'wrap',
                alignItems: 'flex-end',
              }}
            >
              <div className="form-group" style={{ flex: 1, minWidth: '150px', margin: 0 }}>
                <label>City Name</label>
                <input
                  type="text"
                  placeholder="Mumbai"
                  value={cityName}
                  onChange={(e) => setCityName(e.target.value)}
                />
              </div>
              <div className="form-group" style={{ flex: 1, minWidth: '150px', margin: 0 }}>
                <label>State</label>
                <input
                  type="text"
                  placeholder="Maharashtra"
                  value={cityState}
                  onChange={(e) => setCityState(e.target.value)}
                />
              </div>
              <button type="button" className="btn btn-primary" onClick={handleAddCity}>
                Add City
              </button>
            </div>
            <div>
              {citiesError ? (
                <>
                  <p>Could not load cities: {citiesError}</p>
                  <button type="button" className="btn btn-sm btn-primary" onClick={loadCities}>
                    Retry
                  </button>
                </>
              ) : cities.length === 0 ? (
                <div className="empty-state">
                  <p>No cities added yet</p>
                </div>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Name</th>
                      <th>State</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cities.map((c) => (
                      <tr key={c.id}>
                        <td>{c.id}</td>
                        <td>{c.name}</td>
                        <td>{c.state || ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {activeTab === 'movies' && (
          <div id="tab-movies" className="tab-content">
            <div
              style={{
                display: 'flex',
                gap: '1rem',
                marginBottom: '1.5rem',
                flexWrap: 'wrap',
                alignItems: 'flex-end',
              }}
            >
              <div className="form-group" style={{ flex: 1, minWidth: '150px', margin: 0 }}>
                <label>Title</label>
                <input
                  type="text"
                  placeholder="Movie title"
                  value={movieTitle}
                  onChange={(e) => setMovieTitle(e.target.value)}
                />
              </div>
              <div className="form-group" style={{ flex: 1, minWidth: '150px', margin: 0 }}>
                <label>Genre</label>
                <input
                  type="text"
                  placeholder="Action"
                  value={movieGenre}
                  onChange={(e) => setMovieGenre(e.target.value)}
                />
              </div>
              <div className="form-group" style={{ flex: 1, minWidth: '100px', margin: 0 }}>
                <label>Language</label>
                <input
                  type="text"
                  list="movie-language-options"
                  placeholder="Choose or type a language"
                  value={movieLanguage}
                  onChange={(e) => setMovieLanguage(e.target.value)}
                />
                <datalist id="movie-language-options">
                  {TixifyLanguages.map((lang) => (
                    <option key={lang} value={lang} />
                  ))}
                </datalist>
              </div>
              <div className="form-group" style={{ flex: 1, minWidth: '80px', margin: 0 }}>
                <label>Duration (min)</label>
                <input
                  type="number"
                  placeholder="150"
                  value={movieDuration}
                  onChange={(e) => setMovieDuration(e.target.value)}
                />
              </div>
              <div className="form-group" style={{ flex: 1, minWidth: '80px', margin: 0 }}>
                <label>Rating</label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="8.5"
                  value={movieRating}
                  onChange={(e) => setMovieRating(e.target.value)}
                />
              </div>
              <div className="form-group" style={{ flex: 1, minWidth: '120px', margin: 0 }}>
                <label>Release Date</label>
                <input
                  type="date"
                  value={movieRelease}
                  onChange={(e) => setMovieRelease(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label>Description</label>
              <input
                type="text"
                placeholder="Short description"
                value={movieDesc}
                onChange={(e) => setMovieDesc(e.target.value)}
              />
            </div>

            <div className="admin-movie-poster-row">
              <div className="form-group admin-movie-poster-field">
                <label htmlFor="movie-poster-url">Poster Image URL</label>
                <input
                  type="url"
                  id="movie-poster-url"
                  placeholder="https://example.com/movie-poster.jpg"
                  value={moviePosterUrl}
                  onChange={(e) => {
                    const val = e.target.value;
                    setMoviePosterUrl(val);
                    setPosterPreviewState(val.trim() ? 'loading' : 'empty');
                  }}
                  required
                />
                <small>
                  Add a direct image link so the movie appears with its poster across Tixify.
                </small>
              </div>
              <div className="admin-movie-poster-preview" aria-label="Poster preview">
                {moviePosterUrl.trim() && posterPreviewState !== 'error' && (
                  <img
                    src={moviePosterUrl.trim()}
                    alt="Movie poster preview"
                    hidden={posterPreviewState !== 'loaded'}
                    onLoad={() => setPosterPreviewState('loaded')}
                    onError={() => setPosterPreviewState('error')}
                  />
                )}
                {posterPreviewState !== 'loaded' && (
                  <span>
                    {posterPreviewState === 'error'
                      ? 'Image could not load'
                      : 'Poster preview'}
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              onClick={handleAddMovie}
              style={{ marginBottom: '1.5rem' }}
            >
              Add Movie
            </button>

            <div>
              {moviesError ? (
                <>
                  <p>Could not load movies: {moviesError}</p>
                  <button type="button" className="btn btn-sm btn-primary" onClick={loadMovies}>
                    Retry
                  </button>
                </>
              ) : movies.length === 0 ? (
                <div className="empty-state">
                  <p>No movies added yet</p>
                </div>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Title</th>
                      <th>Genre</th>
                      <th>Language</th>
                      <th>Duration</th>
                      <th>Rating</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {movies.map((m) => (
                      <tr key={m.id}>
                        <td>{m.id}</td>
                        <td>{m.title}</td>
                        <td>{m.genre || ''}</td>
                        <td>{m.language || ''}</td>
                        <td>{m.durationMinutes || ''} min</td>
                        <td>{m.rating || ''}</td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            onClick={() => handleDeleteMovie(m.id)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {activeTab === 'theaters' && (
          <div id="tab-theaters" className="tab-content">
            <div
              style={{
                display: 'flex',
                gap: '1rem',
                marginBottom: '1.5rem',
                flexWrap: 'wrap',
                alignItems: 'flex-end',
              }}
            >
              <div className="form-group" style={{ flex: 1, minWidth: '150px', margin: 0 }}>
                <label>Theater Name</label>
                <input
                  type="text"
                  placeholder="e.g., PVR Phoenix Marketcity"
                  value={theaterName}
                  onChange={(e) => setTheaterName(e.target.value)}
                />
              </div>
              <div className="form-group" style={{ flex: 1, minWidth: '150px', margin: 0 }}>
                <label>Address</label>
                <input
                  type="text"
                  placeholder="e.g., Viman Nagar, Pune"
                  value={theaterAddress}
                  onChange={(e) => setTheaterAddress(e.target.value)}
                />
              </div>
              <div className="form-group" style={{ flex: 1, minWidth: '120px', margin: 0 }}>
                <label>City</label>
                <select
                  value={theaterCityId}
                  onChange={(e) => setTheaterCityId(e.target.value)}
                >
                  <option value="">Select City</option>
                  {cities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <button type="button" className="btn btn-primary" onClick={handleAddTheater}>
                Add Theater
              </button>
            </div>
            <div>
              {theatersError ? (
                <>
                  <p>Could not load theaters: {theatersError}</p>
                  <button type="button" className="btn btn-sm btn-primary" onClick={loadTheaters}>
                    Retry
                  </button>
                </>
              ) : theaters.length === 0 ? (
                <div className="empty-state">
                  <p>No theaters added yet</p>
                </div>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Name</th>
                      <th>Address</th>
                      <th>City</th>
                    </tr>
                  </thead>
                  <tbody>
                    {theaters.map((t) => (
                      <tr key={t.id}>
                        <td>{t.id}</td>
                        <td>{t.name}</td>
                        <td>{t.address || ''}</td>
                        <td>{t.city?.name || ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {activeTab === 'screens' && (
          <div id="tab-screens" className="tab-content">
            <div
              style={{
                display: 'flex',
                gap: '1rem',
                marginBottom: '1.5rem',
                flexWrap: 'wrap',
                alignItems: 'flex-end',
              }}
            >
              <div className="form-group" style={{ flex: 1, minWidth: '150px', margin: 0 }}>
                <label>Screen Name</label>
                <input
                  type="text"
                  placeholder="Screen 1"
                  value={screenName}
                  onChange={(e) => setScreenName(e.target.value)}
                />
              </div>
              <div className="form-group" style={{ flex: 1, minWidth: '100px', margin: 0 }}>
                <label>Total Seats</label>
                <input
                  type="number"
                  placeholder="100"
                  value={screenSeats}
                  onChange={(e) => setScreenSeats(e.target.value)}
                />
              </div>
              <div className="form-group" style={{ flex: 1, minWidth: '150px', margin: 0 }}>
                <label>Theater</label>
                <select
                  value={screenTheaterId}
                  onChange={(e) => setScreenTheaterId(e.target.value)}
                >
                  <option value="">Select Theater</option>
                  {theaters.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.city?.name || ''})
                    </option>
                  ))}
                </select>
              </div>
              <button type="button" className="btn btn-primary" onClick={handleAddScreen}>
                Add Screen
              </button>
            </div>
            <div>
              {screensError ? (
                <>
                  <p>Could not load screens: {screensError}</p>
                  <button type="button" className="btn btn-sm btn-primary" onClick={loadScreens}>
                    Retry
                  </button>
                </>
              ) : screens.length === 0 ? (
                <div className="empty-state">
                  <p>No screens added yet</p>
                </div>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Name</th>
                      <th>Seats</th>
                      <th>Theater</th>
                    </tr>
                  </thead>
                  <tbody>
                    {screens.map((s) => (
                      <tr key={s.id}>
                        <td>{s.id}</td>
                        <td>{s.name}</td>
                        <td>{s.totalSeats || ''}</td>
                        <td>{s.theater?.name || ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {activeTab === 'seats' && (
          <div id="tab-seats" className="tab-content">
            <div
              style={{
                display: 'flex',
                gap: '1rem',
                marginBottom: '1rem',
                flexWrap: 'wrap',
                alignItems: 'flex-end',
              }}
            >
              <div className="form-group" style={{ flex: 1, minWidth: '120px', margin: 0 }}>
                <label>Screen</label>
                <select value={seatScreenId} onChange={(e) => setSeatScreenId(e.target.value)}>
                  <option value="">Select Screen</option>
                  {screens.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} — {s.theater?.name || ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group" style={{ flex: 1, minWidth: '80px', margin: 0 }}>
                <label>Row (e.g. A)</label>
                <input
                  type="text"
                  placeholder="A"
                  maxLength={2}
                  value={seatRow}
                  onChange={(e) => setSeatRow(e.target.value)}
                />
              </div>
              <div className="form-group" style={{ flex: 1, minWidth: '60px', margin: 0 }}>
                <label>From Col</label>
                <input
                  type="number"
                  placeholder="1"
                  min={1}
                  value={seatColFrom}
                  onChange={(e) => setSeatColFrom(e.target.value)}
                />
              </div>
              <div className="form-group" style={{ flex: 1, minWidth: '60px', margin: 0 }}>
                <label>To Col</label>
                <input
                  type="number"
                  placeholder="10"
                  min={1}
                  value={seatColTo}
                  onChange={(e) => setSeatColTo(e.target.value)}
                />
              </div>
              <div className="form-group" style={{ flex: 1, minWidth: '100px', margin: 0 }}>
                <label>Type</label>
                <select value={seatType} onChange={(e) => setSeatType(e.target.value)}>
                  <option value="REGULAR">REGULAR</option>
                  <option value="PREMIUM">PREMIUM</option>
                  <option value="VIP">VIP</option>
                </select>
              </div>
              <button type="button" className="btn btn-primary" onClick={handleAddSeats}>
                Add Seats
              </button>
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '1rem' }}>
              Tip: This will create seats from col "From" to col "To" for the given row (e.g. A1,
              A2...A10)
            </p>
            <div>
              {!seatScreenId ? null : seatsError ? (
                <>
                  <p>Could not load seats: {seatsError}</p>
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={() => loadSeatsForScreen(seatScreenId)}
                  >
                    Retry
                  </button>
                </>
              ) : seats.length === 0 ? (
                <div className="empty-state">
                  <p>No seats for this screen</p>
                </div>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Seat #</th>
                      <th>Row</th>
                      <th>Col</th>
                      <th>Type</th>
                    </tr>
                  </thead>
                  <tbody>
                    {seats.map((s) => (
                      <tr key={s.id}>
                        <td>{s.id}</td>
                        <td>{s.seatNumber}</td>
                        <td>{s.row || ''}</td>
                        <td>{s.col || ''}</td>
                        <td>{s.seatType || ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {activeTab === 'shows' && (
          <div id="tab-shows" className="tab-content">
            <div
              style={{
                display: 'flex',
                gap: '1rem',
                marginBottom: '1.5rem',
                flexWrap: 'wrap',
                alignItems: 'flex-end',
              }}
            >
              <div className="form-group" style={{ flex: 1, minWidth: '150px', margin: 0 }}>
                <label>Movie</label>
                <select value={showMovieId} onChange={(e) => setShowMovieId(e.target.value)}>
                  <option value="">Select Movie</option>
                  {movies.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group" style={{ flex: 1, minWidth: '150px', margin: 0 }}>
                <label>Screen</label>
                <select value={showScreenId} onChange={(e) => setShowScreenId(e.target.value)}>
                  <option value="">Select Screen</option>
                  {screens.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} — {s.theater?.name || ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group" style={{ flex: 1, minWidth: '120px', margin: 0 }}>
                <label>Date</label>
                <input
                  type="date"
                  min={today}
                  value={showDate}
                  onChange={(e) => setShowDate(e.target.value)}
                  required
                />
              </div>
              <div className="form-group" style={{ flex: 1, minWidth: '100px', margin: 0 }}>
                <label>Start Time</label>
                <input
                  type="time"
                  value={showStart}
                  onChange={(e) => setShowStart(e.target.value)}
                  required
                />
              </div>
              <div className="form-group" style={{ flex: 1, minWidth: '100px', margin: 0 }}>
                <label>End Time</label>
                <input
                  type="time"
                  value={showEnd}
                  onChange={(e) => setShowEnd(e.target.value)}
                />
              </div>
              <div className="form-group" style={{ flex: 1, minWidth: '80px', margin: 0 }}>
                <label>Ticket Price (₹)</label>
                <input
                  type="number"
                  placeholder="250"
                  min={1}
                  step={1}
                  value={showPrice}
                  onChange={(e) => setShowPrice(e.target.value)}
                  required
                />
              </div>
              <button type="button" className="btn btn-primary" onClick={handleAddShow}>
                Add Show
              </button>
            </div>
            <div>
              {showsError ? (
                <>
                  <p>Could not load shows: {showsError}</p>
                  <button type="button" className="btn btn-sm btn-primary" onClick={loadShows}>
                    Retry
                  </button>
                </>
              ) : shows.length === 0 ? (
                <div className="empty-state">
                  <p>No shows added yet</p>
                </div>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Movie</th>
                      <th>Screen</th>
                      <th>Date</th>
                      <th>Time</th>
                      <th>Price</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shows.map((s) => (
                      <tr key={s.id}>
                        <td>{s.id}</td>
                        <td>{s.movie?.title || ''}</td>
                        <td>
                          {s.screen?.name || ''} ({s.screen?.theater?.name || ''})
                        </td>
                        <td>{s.showDate}</td>
                        <td>
                          {s.startTime}-{s.endTime || ''}
                        </td>
                        <td>₹{s.ticketPrice || 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
