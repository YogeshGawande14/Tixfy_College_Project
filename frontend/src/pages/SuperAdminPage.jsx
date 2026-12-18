import { useCallback, useEffect, useState } from 'react';
import { CityAPI, MovieAPI, PortalAPI } from '../api';
import { Layout } from '../components';

const EMPTY_MOVIE = {
  id: '',
  title: '',
  slug: '',
  genre: '',
  language: '',
  certification: '',
  durationMinutes: '',
  rating: '',
  releaseDate: '',
  posterUrl: '',
  wideBannerUrl: '',
  trailerUrl: '',
  castCrewJson: '',
  description: '',
};

export function SuperAdminPage() {
  const [activeTab, setActiveTab] = useState('approvals');

  // Theatre approvals
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [theatres, setTheatres] = useState([]);
  const [approvalMessage, setApprovalMessage] = useState('Loading applications…');
  const [theatreError, setTheatreError] = useState(false);

  // Movies
  const [movies, setMovies] = useState([]);
  const [movieMessage, setMovieMessage] = useState('Loading movies…');
  const [moviesLoadError, setMoviesLoadError] = useState(false);
  const [movieModalOpen, setMovieModalOpen] = useState(false);
  const [movieForm, setMovieForm] = useState(EMPTY_MOVIE);
  const [movieFormError, setMovieFormError] = useState('');
  const [savingMovie, setSavingMovie] = useState(false);

  // Cities
  const [cities, setCities] = useState([]);
  const [cityMessage, setCityMessage] = useState('Loading cities…');
  const [citiesLoadError, setCitiesLoadError] = useState(false);
  const [cityModalOpen, setCityModalOpen] = useState(false);
  const [cityName, setCityName] = useState('');
  const [cityState, setCityState] = useState('');
  const [cityFormError, setCityFormError] = useState('');

  // Reject dialog
  const [rejectId, setRejectId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState('');
  const [rejecting, setRejecting] = useState(false);

  // Suspend dialog
  const [suspendTarget, setSuspendTarget] = useState(null); // { type, id, name }
  const [suspendReason, setSuspendReason] = useState('');
  const [suspendError, setSuspendError] = useState('');
  const [suspending, setSuspending] = useState(false);

  const loadTheatres = useCallback(async (filter = statusFilter) => {
    setApprovalMessage('Loading theatre applications…');
    setTheatreError(false);
    try {
      const list = await PortalAPI.theatres(filter);
      const arr = Array.isArray(list) ? list : [];
      setTheatres(arr);
      setApprovalMessage(`${arr.length} theatre${arr.length === 1 ? '' : 's'}`);
    } catch (error) {
      setApprovalMessage(error.message || 'Something went wrong. Please try again.');
      setTheatreError(true);
    }
  }, [statusFilter]);

  const loadMovies = useCallback(async () => {
    setMovieMessage('Loading movies…');
    setMoviesLoadError(false);
    try {
      const list = await PortalAPI.movies();
      const arr = Array.isArray(list) ? list : [];
      setMovies(arr);
      setMovieMessage(`${arr.length} movie${arr.length === 1 ? '' : 's'} on Tixify`);
    } catch (error) {
      setMovieMessage(error.message || 'Something went wrong. Please try again.');
      setMoviesLoadError(true);
    }
  }, []);

  const loadCities = useCallback(async () => {
    setCityMessage('Loading cities…');
    setCitiesLoadError(false);
    try {
      const list = await PortalAPI.cities();
      const arr = Array.isArray(list) ? list : [];
      setCities(arr);
      setCityMessage(`${arr.length} platform cities`);
    } catch (error) {
      setCityMessage(error.message || 'Something went wrong. Please try again.');
      setCitiesLoadError(true);
    }
  }, []);

  useEffect(() => {
    loadTheatres(statusFilter);
  }, [statusFilter, loadTheatres]);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    if (tab === 'movies') loadMovies();
    if (tab === 'cities') loadCities();
  };

  const handleTheatreAction = async (app, status) => {
    if (status === 'REJECTED') {
      setRejectId(app.id);
      setRejectReason('');
      setRejectError('');
      return;
    }
    if (status === 'SUSPENDED') {
      setSuspendTarget({ type: 'theatre', id: app.id, name: app.name });
      setSuspendReason('');
      setSuspendError('');
      return;
    }
    try {
      await PortalAPI.setTheatreStatus(app.id, status);
      setApprovalMessage(`Theatre ${status.toLowerCase()}.`);
      await loadTheatres(statusFilter);
    } catch (error) {
      setApprovalMessage(error.message || 'Something went wrong. Please try again.');
    }
  };

  const handleRejectSubmit = async (event) => {
    event.preventDefault();
    const reason = rejectReason.trim();
    if (!reason || !rejectId) return;
    setRejecting(true);
    setRejectError('');
    try {
      await PortalAPI.setTheatreStatus(rejectId, 'REJECTED', reason);
      setRejectId(null);
      setRejectReason('');
      setApprovalMessage('Theatre application rejected.');
      await loadTheatres(statusFilter);
    } catch (error) {
      setRejectError(error.message || 'Something went wrong. Please try again.');
    } finally {
      setRejecting(false);
    }
  };

  const handleSuspendSubmit = async (event) => {
    event.preventDefault();
    if (!suspendTarget) return;
    const reason = suspendReason.trim();
    if (!reason) return;
    setSuspending(true);
    setSuspendError('');
    try {
      const { type, id } = suspendTarget;
      if (type === 'theatre') await PortalAPI.setTheatreStatus(id, 'SUSPENDED', reason);
      if (type === 'movie') await PortalAPI.setMovieStatus(id, 'SUSPENDED', reason);
      if (type === 'city') await PortalAPI.setCityStatus(id, 'SUSPENDED', reason);
      setSuspendTarget(null);
      if (type === 'theatre') await loadTheatres(statusFilter);
      if (type === 'movie') await loadMovies();
      if (type === 'city') await loadCities();
    } catch (error) {
      setSuspendError(error.message || 'Something went wrong. Please try again.');
    } finally {
      setSuspending(false);
    }
  };

  const openAddMovie = () => {
    setMovieForm(EMPTY_MOVIE);
    setMovieFormError('');
    setMovieModalOpen(true);
  };

  const openEditMovie = (movie) => {
    setMovieForm({
      id: String(movie.id),
      title: movie.title || '',
      slug: movie.slug || '',
      genre: movie.genre || '',
      language: movie.language || '',
      certification: movie.certification || '',
      durationMinutes: String(movie.durationMinutes || ''),
      rating: movie.rating ?? '',
      releaseDate: movie.releaseDate || '',
      posterUrl: movie.posterUrl || '',
      wideBannerUrl: movie.wideBannerUrl || '',
      trailerUrl: movie.trailerUrl || '',
      castCrewJson: movie.castCrewJson || '',
      description: movie.description || '',
    });
    setMovieFormError('');
    setMovieModalOpen(true);
  };

  const handleSaveMovie = async (event) => {
    event.preventDefault();
    setMovieFormError('');

    let castCrewJson = null;
    const castValue = movieForm.castCrewJson.trim();
    if (castValue) {
      try {
        JSON.parse(castValue);
        castCrewJson = castValue;
      } catch {
        setMovieFormError('Cast and crew must be valid JSON.');
        return;
      }
    }

    const data = {
      title: movieForm.title.trim(),
      slug: movieForm.slug.trim() || null,
      genre: movieForm.genre.trim(),
      language: movieForm.language.trim(),
      certification: movieForm.certification || null,
      durationMinutes: Number(movieForm.durationMinutes),
      rating: movieForm.rating !== '' ? Number(movieForm.rating) : null,
      releaseDate: movieForm.releaseDate || null,
      posterUrl: movieForm.posterUrl.trim(),
      wideBannerUrl: movieForm.wideBannerUrl.trim() || null,
      trailerUrl: movieForm.trailerUrl.trim() || null,
      castCrewJson,
      description: movieForm.description.trim(),
    };

    setSavingMovie(true);
    try {
      if (movieForm.id) {
        await MovieAPI.update(movieForm.id, data);
      } else {
        await MovieAPI.add(data);
      }
      setMovieModalOpen(false);
      setMovieForm(EMPTY_MOVIE);
      await loadMovies();
      setApprovalMessage('Movie details saved.');
    } catch (error) {
      setMovieFormError(error.message || 'Something went wrong. Please try again.');
    } finally {
      setSavingMovie(false);
    }
  };

  const handleResumeMovie = async (id) => {
    try {
      await PortalAPI.setMovieStatus(id, 'ACTIVE');
      await loadMovies();
    } catch (error) {
      setMovieMessage(error.message || 'Something went wrong. Please try again.');
    }
  };

  const handleAddCity = async (event) => {
    event.preventDefault();
    setCityFormError('');
    try {
      await CityAPI.add({ name: cityName.trim(), state: cityState.trim() });
      setCityName('');
      setCityState('');
      setCityModalOpen(false);
      await loadCities();
    } catch (error) {
      setCityFormError(error.message || 'Something went wrong. Please try again.');
    }
  };

  const handleResumeCity = async (id) => {
    try {
      await PortalAPI.setCityStatus(id, 'ACTIVE');
      await loadCities();
    } catch (error) {
      setCityMessage(error.message || 'Something went wrong. Please try again.');
    }
  };

  return (
    <Layout bodyClass="portal-page">
      <main className="portal-shell">
        <header className="portal-dashboard-head">
          <div>
            <p className="eyebrow">PLATFORM GOVERNANCE</p>
            <h1>Tixify command center</h1>
            <p>Manage theatres, movies, and cities from one Super Admin workspace.</p>
          </div>
        </header>

        <div className="portal-tabs" role="tablist" aria-label="Super Admin workspace">
          {[
            ['approvals', 'Theatre approvals'],
            ['movies', 'Movies'],
            ['cities', 'Cities'],
          ].map(([key, label]) => (
            <button
              key={key}
              className="portal-tab"
              type="button"
              role="tab"
              aria-selected={activeTab === key}
              onClick={() => handleTabChange(key)}
            >
              {label}
            </button>
          ))}
        </div>

        <section
          className="super-admin-approvals"
          id="super-admin-approvals"
          hidden={activeTab !== 'approvals'}
        >
          <div className="portal-panel-heading">
            <div>
              <h2>Applications and access</h2>
              <p id="super-admin-approval-message" className="portal-form-hint" aria-live="polite">
                {approvalMessage}
              </p>
            </div>
            <div style={{ display: 'flex', gap: '.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <label htmlFor="super-admin-status-filter">Show</label>
              <select
                id="super-admin-status-filter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="ALL">All theatres</option>
                <option value="PENDING">Pending review</option>
                <option value="ACTIVE">Active</option>
                <option value="REJECTED">Rejected</option>
                <option value="SUSPENDED">Suspended</option>
              </select>
              <button
                className="btn btn-outline btn-sm"
                id="super-admin-refresh"
                type="button"
                onClick={() => loadTheatres(statusFilter)}
              >
                Refresh
              </button>
            </div>
          </div>

          <div className="portal-list" id="super-admin-theatre-list">
            {theatreError ? (
              <div className="portal-empty">
                Could not load theatre applications. Use the retry button.
              </div>
            ) : theatres.length === 0 ? (
              <div className="portal-empty">No applications match this filter.</div>
            ) : (
              theatres.map((app) => {
                const statusLower = String(app.status || 'PENDING').toLowerCase();
                return (
                  <article key={app.id} className="portal-row-card">
                    <div>
                      <div className="governance-title-row">
                        <h3>{app.name}</h3>
                        <span className={`portal-status ${statusLower}`}>{app.status}</span>
                      </div>
                      <p>
                        {app.cityName} · {app.address}
                      </p>
                      <p>
                        {app.managerName} · {app.managerEmail} · {app.managerPhone}
                      </p>
                      <small>
                        {app.totalScreens} screens · {app.seatingCapacity} seats · Licence{' '}
                        {app.licenseNumber} · Submitted {app.createdAt || '—'}
                      </small>
                      {app.rejectionReason && <p>Rejection reason: {app.rejectionReason}</p>}
                      {app.suspensionReason && <p>Suspension reason: {app.suspensionReason}</p>}
                    </div>
                    <div className="portal-row-actions">
                      {app.status === 'PENDING' && (
                        <>
                          <button
                            className="btn btn-primary btn-sm"
                            type="button"
                            onClick={() => handleTheatreAction(app, 'ACTIVE')}
                          >
                            Approve
                          </button>
                          <button
                            className="btn btn-outline btn-sm"
                            type="button"
                            onClick={() => handleTheatreAction(app, 'REJECTED')}
                          >
                            Reject
                          </button>
                        </>
                      )}
                      {app.status === 'ACTIVE' && (
                        <button
                          className="btn btn-outline btn-sm"
                          type="button"
                          onClick={() => handleTheatreAction(app, 'SUSPENDED')}
                        >
                          Suspend
                        </button>
                      )}
                      {app.status === 'SUSPENDED' && (
                        <button
                          className="btn btn-primary btn-sm"
                          type="button"
                          onClick={() => handleTheatreAction(app, 'ACTIVE')}
                        >
                          Reactivate
                        </button>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>

        <section
          className="portal-panel super-admin-governance-panel"
          hidden={activeTab !== 'movies'}
        >
          <div className="portal-panel-heading">
            <div>
              <h2>Movies</h2>
              <p id="super-admin-movie-message" className="portal-form-hint" aria-live="polite">
                {movieMessage}
              </p>
            </div>
            <div className="portal-row-actions">
              <button
                className="btn btn-outline btn-sm"
                id="super-admin-movie-refresh"
                type="button"
                onClick={loadMovies}
              >
                Refresh
              </button>
              <button
                className="btn btn-primary btn-sm"
                id="super-admin-add-movie"
                type="button"
                onClick={openAddMovie}
              >
                Add movie
              </button>
            </div>
          </div>
          <p className="portal-form-hint">
            Manage movie details and availability. Suspending a movie hides its future shows from
            customers.
          </p>
          <div className="portal-list" id="super-admin-movie-list">
            {moviesLoadError ? (
              <div className="portal-empty">Could not load movies. Try again.</div>
            ) : movies.length === 0 ? (
              <div className="portal-empty">No movie records yet. Add the first movie above.</div>
            ) : (
              movies.map((movie) => {
                const status = movie.status || 'ACTIVE';
                const statusClass =
                  status === 'SUSPENDED' || status === 'ARCHIVED' ? 'suspended' : 'active';
                return (
                  <article key={movie.id} className="portal-row-card">
                    <div>
                      <div className="governance-title-row">
                        <h3>{movie.title}</h3>
                        <span className={`portal-status ${statusClass}`}>{status}</span>
                      </div>
                      <p>
                        {[
                          movie.genre,
                          movie.language,
                          movie.certification,
                          movie.durationMinutes ? `${movie.durationMinutes} min` : '',
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                      {movie.suspensionReason && (
                        <small>Suspension reason: {movie.suspensionReason}</small>
                      )}
                    </div>
                    <div className="portal-row-actions">
                      <button
                        className="btn btn-outline btn-sm"
                        type="button"
                        onClick={() => openEditMovie(movie)}
                      >
                        Edit
                      </button>
                      {status === 'SUSPENDED' ? (
                        <button
                          className="btn btn-primary btn-sm"
                          type="button"
                          onClick={() => handleResumeMovie(movie.id)}
                        >
                          Reactivate
                        </button>
                      ) : (
                        <button
                          className="btn btn-outline btn-sm"
                          type="button"
                          onClick={() => {
                            setSuspendTarget({ type: 'movie', id: movie.id, name: movie.title });
                            setSuspendReason('');
                            setSuspendError('');
                          }}
                        >
                          Suspend
                        </button>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>

        <section
          className="portal-panel super-admin-governance-panel"
          hidden={activeTab !== 'cities'}
        >
          <div className="portal-panel-heading">
            <div>
              <h2>Cities</h2>
              <p id="super-admin-city-message" className="portal-form-hint" aria-live="polite">
                {cityMessage}
              </p>
            </div>
            <div className="portal-row-actions">
              <button
                className="btn btn-outline btn-sm"
                id="super-admin-city-refresh"
                type="button"
                onClick={loadCities}
              >
                Refresh
              </button>
              <button
                className="btn btn-primary btn-sm"
                id="super-admin-add-city"
                type="button"
                onClick={() => {
                  setCityName('');
                  setCityState('');
                  setCityFormError('');
                  setCityModalOpen(true);
                }}
              >
                Add city
              </button>
            </div>
          </div>
          <p className="portal-form-hint">
            Suspending a city hides its theatres and future shows from customers and blocks new
            show scheduling there.
          </p>
          <div className="portal-list" id="super-admin-city-list">
            {citiesLoadError ? (
              <div className="portal-empty">Could not load cities. Try again.</div>
            ) : cities.length === 0 ? (
              <div className="portal-empty">No cities have been added yet.</div>
            ) : (
              cities.map((city) => {
                const status = city.active === false ? 'SUSPENDED' : 'ACTIVE';
                return (
                  <article key={city.id} className="portal-row-card">
                    <div>
                      <div className="governance-title-row">
                        <h3>{city.name}</h3>
                        <span
                          className={`portal-status ${status === 'ACTIVE' ? 'active' : 'suspended'}`}
                        >
                          {status}
                        </span>
                      </div>
                      <p>{city.state || 'State not set'}</p>
                      {city.suspensionReason && (
                        <small>Suspension reason: {city.suspensionReason}</small>
                      )}
                    </div>
                    <div className="portal-row-actions">
                      {status === 'ACTIVE' ? (
                        <button
                          className="btn btn-outline btn-sm"
                          type="button"
                          onClick={() => {
                            setSuspendTarget({ type: 'city', id: city.id, name: city.name });
                            setSuspendReason('');
                            setSuspendError('');
                          }}
                        >
                          Suspend
                        </button>
                      ) : (
                        <button
                          className="btn btn-primary btn-sm"
                          type="button"
                          onClick={() => handleResumeCity(city.id)}
                        >
                          Reactivate
                        </button>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>

        {/* Reject Dialog */}
        {rejectId != null && (
          <dialog className="portal-dialog" id="super-admin-reject-dialog" open>
            <form id="super-admin-reject-form" onSubmit={handleRejectSubmit}>
              <h2>Reject theatre application</h2>
              <p>Add a short reason so the applicant understands the decision.</p>
              <label htmlFor="super-admin-reject-reason">Reason</label>
              <textarea
                id="super-admin-reject-reason"
                maxLength={500}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                required
              />
              <p className="portal-form-error" id="super-admin-reject-error" aria-live="polite">
                {rejectError}
              </p>
              <div className="portal-row-actions">
                <button
                  className="btn btn-outline"
                  type="button"
                  onClick={() => setRejectId(null)}
                >
                  Cancel
                </button>
                <button className="btn btn-primary" type="submit" disabled={rejecting}>
                  Confirm rejection
                </button>
              </div>
            </form>
          </dialog>
        )}

        {/* Movie Dialog */}
        {movieModalOpen && (
          <dialog
            className="portal-dialog governance-editor-dialog"
            id="super-admin-movie-dialog"
            open
          >
            <form
              id="super-admin-movie-form"
              className="portal-form governance-form"
              onSubmit={handleSaveMovie}
            >
              <h2 id="super-admin-movie-form-title">
                {movieForm.id ? 'Edit movie' : 'Add movie'}
              </h2>
              <div className="portal-form-grid">
                <div className="form-group">
                  <label htmlFor="super-admin-movie-title">Title</label>
                  <input
                    id="super-admin-movie-title"
                    required
                    maxLength={180}
                    value={movieForm.title}
                    onChange={(e) => setMovieForm((p) => ({ ...p, title: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="super-admin-movie-poster">Poster URL</label>
                  <input
                    id="super-admin-movie-poster"
                    type="url"
                    required
                    value={movieForm.posterUrl}
                    onChange={(e) => setMovieForm((p) => ({ ...p, posterUrl: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="super-admin-movie-genre">Genre</label>
                  <input
                    id="super-admin-movie-genre"
                    value={movieForm.genre}
                    onChange={(e) => setMovieForm((p) => ({ ...p, genre: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="super-admin-movie-language">Language</label>
                  <input
                    id="super-admin-movie-language"
                    value={movieForm.language}
                    onChange={(e) => setMovieForm((p) => ({ ...p, language: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="super-admin-movie-certification">Certification</label>
                  <select
                    id="super-admin-movie-certification"
                    value={movieForm.certification}
                    onChange={(e) =>
                      setMovieForm((p) => ({ ...p, certification: e.target.value }))
                    }
                  >
                    <option value="">Not set</option>
                    <option>U</option>
                    <option>UA</option>
                    <option>A</option>
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="super-admin-movie-runtime">Runtime (minutes)</label>
                  <input
                    id="super-admin-movie-runtime"
                    type="number"
                    min={1}
                    max={600}
                    required
                    value={movieForm.durationMinutes}
                    onChange={(e) =>
                      setMovieForm((p) => ({ ...p, durationMinutes: e.target.value }))
                    }
                  />
                </div>
              </div>
              <details className="governance-optional-details">
                <summary>More details (optional)</summary>
                <div className="portal-form-grid">
                  <div className="form-group">
                    <label htmlFor="super-admin-movie-slug">Slug</label>
                    <input
                      id="super-admin-movie-slug"
                      maxLength={180}
                      placeholder="Generated from title if left empty"
                      value={movieForm.slug}
                      onChange={(e) => setMovieForm((p) => ({ ...p, slug: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="super-admin-movie-rating">Rating</label>
                    <input
                      id="super-admin-movie-rating"
                      type="number"
                      min={0}
                      max={10}
                      step="0.1"
                      value={movieForm.rating}
                      onChange={(e) => setMovieForm((p) => ({ ...p, rating: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="super-admin-movie-release">Release date</label>
                    <input
                      id="super-admin-movie-release"
                      type="date"
                      value={movieForm.releaseDate}
                      onChange={(e) =>
                        setMovieForm((p) => ({ ...p, releaseDate: e.target.value }))
                      }
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="super-admin-movie-banner">Wide banner URL</label>
                    <input
                      id="super-admin-movie-banner"
                      type="url"
                      value={movieForm.wideBannerUrl}
                      onChange={(e) =>
                        setMovieForm((p) => ({ ...p, wideBannerUrl: e.target.value }))
                      }
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="super-admin-movie-trailer">Trailer URL</label>
                    <input
                      id="super-admin-movie-trailer"
                      type="url"
                      value={movieForm.trailerUrl}
                      onChange={(e) =>
                        setMovieForm((p) => ({ ...p, trailerUrl: e.target.value }))
                      }
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="super-admin-movie-cast">Cast &amp; crew (JSON)</label>
                    <input
                      id="super-admin-movie-cast"
                      placeholder='[{"name":"Actor","role":"Cast"}]'
                      value={movieForm.castCrewJson}
                      onChange={(e) =>
                        setMovieForm((p) => ({ ...p, castCrewJson: e.target.value }))
                      }
                    />
                  </div>
                  <div className="form-group governance-full-width">
                    <label htmlFor="super-admin-movie-description">Synopsis</label>
                    <textarea
                      id="super-admin-movie-description"
                      rows={3}
                      maxLength={2000}
                      value={movieForm.description}
                      onChange={(e) =>
                        setMovieForm((p) => ({ ...p, description: e.target.value }))
                      }
                    />
                  </div>
                </div>
              </details>
              <p className="portal-form-error" id="super-admin-movie-error" aria-live="polite">
                {movieFormError}
              </p>
              <div className="portal-row-actions">
                <button
                  className="btn btn-outline"
                  type="button"
                  onClick={() => setMovieModalOpen(false)}
                >
                  Cancel
                </button>
                <button className="btn btn-primary" type="submit" disabled={savingMovie}>
                  {movieForm.id ? 'Save changes' : 'Save movie'}
                </button>
              </div>
            </form>
          </dialog>
        )}

        {/* City Dialog */}
        {cityModalOpen && (
          <dialog
            className="portal-dialog governance-editor-dialog"
            id="super-admin-city-dialog"
            open
          >
            <form
              id="super-admin-city-form"
              className="portal-form governance-form"
              onSubmit={handleAddCity}
            >
              <h2>Add city</h2>
              <div className="form-group">
                <label htmlFor="super-admin-city-name">City</label>
                <input
                  id="super-admin-city-name"
                  required
                  maxLength={100}
                  value={cityName}
                  onChange={(e) => setCityName(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="super-admin-city-state">State</label>
                <input
                  id="super-admin-city-state"
                  maxLength={100}
                  value={cityState}
                  onChange={(e) => setCityState(e.target.value)}
                />
              </div>
              <p className="portal-form-error" id="super-admin-city-error" aria-live="polite">
                {cityFormError}
              </p>
              <div className="portal-row-actions">
                <button
                  className="btn btn-outline"
                  type="button"
                  onClick={() => setCityModalOpen(false)}
                >
                  Cancel
                </button>
                <button className="btn btn-primary" type="submit">
                  Save city
                </button>
              </div>
            </form>
          </dialog>
        )}

        {/* Suspend Dialog */}
        {suspendTarget && (
          <dialog className="portal-dialog" id="super-admin-suspend-dialog" open>
            <form id="super-admin-suspend-form" onSubmit={handleSuspendSubmit}>
              <h2 id="super-admin-suspend-title">Suspend {suspendTarget.type}</h2>
              <p id="super-admin-suspend-copy">
                Add a reason for suspending {suspendTarget.name}. Its public listing and upcoming
                shows will be hidden.
              </p>
              <label htmlFor="super-admin-suspend-reason">Reason</label>
              <textarea
                id="super-admin-suspend-reason"
                maxLength={500}
                value={suspendReason}
                onChange={(e) => setSuspendReason(e.target.value)}
                required
              />
              <p className="portal-form-error" id="super-admin-suspend-error" aria-live="polite">
                {suspendError}
              </p>
              <div className="portal-row-actions">
                <button
                  className="btn btn-outline"
                  type="button"
                  onClick={() => setSuspendTarget(null)}
                >
                  Cancel
                </button>
                <button className="btn btn-primary" type="submit" disabled={suspending}>
                  Confirm suspension
                </button>
              </div>
            </form>
          </dialog>
        )}
      </main>
    </Layout>
  );
}
