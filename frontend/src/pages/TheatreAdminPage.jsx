import { useCallback, useEffect, useRef, useState } from 'react';
import { MovieAPI, PortalAPI, ShowAPI, UserAPI } from '../api';
import { Layout } from '../components';
import { ScreenTierEditor, validateAndBuildTierLayout } from '../components/ScreenTierEditor';
import { useAuth } from '../context/AuthContext';

const DEFAULT_BOOKING_RULES = {
  maxSeatsPerBooking: 10,
  minSeatsRequired: 1,
  allowCrossTierSelection: true,
  preventSingleSeatGap: true,
  seatHoldTimeoutSeconds: 600,
};

function dateText(value) {
  return value ? new Date(`${value}T00:00:00`).toLocaleDateString() : '—';
}

function moneyText(value) {
  return `₹${Number(value || 0).toLocaleString('en-IN')}`;
}

export function TheatreAdminPage() {
  const { portalUser, loginPortal } = useAuth();

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  // Dashboard state
  const [authenticated, setAuthenticated] = useState(false);
  const [dashboard, setDashboard] = useState(null);
  const [activeTab, setActiveTab] = useState('shows');

  const [movies, setMovies] = useState([]);
  const [screens, setScreens] = useState([]);
  const [shows, setShows] = useState([]);
  const [occupancies, setOccupancies] = useState({});
  const [bookings, setBookings] = useState([]);
  const [bookingsError, setBookingsError] = useState('');

  // Show form
  const [editShowId, setEditShowId] = useState('');
  const [showMovieId, setShowMovieId] = useState('');
  const [showScreenId, setShowScreenId] = useState('');
  const [showDate, setShowDate] = useState('');
  const [showPrice, setShowPrice] = useState('');
  const [showStart, setShowStart] = useState('');
  const [showEnd, setShowEnd] = useState('');
  const [showError, setShowError] = useState('');
  const showFormRef = useRef(null);

  // Screen form
  const [editScreenId, setEditScreenId] = useState('');
  const [screenName, setScreenName] = useState('');
  const [screenSeats, setScreenSeats] = useState('');
  const [screenError, setScreenError] = useState('');
  const [tierRows, setTierRows] = useState([]);
  const [bookingRules, setBookingRules] = useState({ ...DEFAULT_BOOKING_RULES });
  const [blockedSeats, setBlockedSeats] = useState([]);
  const screenFormRef = useRef(null);

  const loadMovies = useCallback(async () => {
    try {
      const data = await MovieAPI.getAll();
      setMovies(Array.isArray(data) ? data : []);
    } catch (error) {
      setShowError(`Could not load movies: ${error.message || 'Please try again.'}`);
    }
  }, []);

  const loadScreens = useCallback(async () => {
    try {
      const [screenList, info] = await Promise.all([PortalAPI.screens(), PortalAPI.dashboard()]);
      setScreens(Array.isArray(screenList) ? screenList : []);
      setDashboard(info);
    } catch (error) {
      setScreenError(error.message || 'Something went wrong. Please try again.');
    }
  }, []);

  const loadShows = useCallback(async () => {
    try {
      const list = await PortalAPI.shows();
      const arr = Array.isArray(list) ? list : [];
      setShows(arr);
      const results = await Promise.allSettled(arr.map((s) => ShowAPI.getOccupancy(s.id)));
      const map = {};
      arr.forEach((s, i) => {
        if (results[i].status === 'fulfilled') map[s.id] = results[i].value;
      });
      setOccupancies(map);
    } catch (error) {
      setShowError(error.message || 'Something went wrong. Please try again.');
    }
  }, []);

  const loadBookings = useCallback(async () => {
    try {
      const list = await PortalAPI.bookings();
      setBookings(Array.isArray(list) ? list : []);
      setBookingsError('');
    } catch (error) {
      setBookingsError(error.message || 'Something went wrong. Please try again.');
    }
  }, []);

  const loadDashboard = useCallback(async () => {
    const info = await PortalAPI.dashboard();
    setDashboard(info);
    setAuthenticated(true);
    await Promise.all([loadMovies(), loadScreens(), loadShows(), loadBookings()]);
  }, [loadMovies, loadScreens, loadShows, loadBookings]);

  useEffect(() => {
    const token = sessionStorage.getItem('tixify_portal_token');
    if (token && portalUser?.role === 'THEATRE_ADMIN') {
      loadDashboard().catch((error) => {
        setAuthenticated(false);
        setLoginError(
          `${error.message || 'Could not load dashboard.'} Sign in again if your session expired.`
        );
      });
    }
  }, [portalUser?.role, loadDashboard]);

  const handleLogin = async (event) => {
    event.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      const result = await UserAPI.portalLogin({
        email: loginEmail.trim(),
        password: loginPassword,
      });
      if (result.role !== 'THEATRE_ADMIN') {
        throw new Error('Use the Super Admin portal for this account.');
      }
      loginPortal(result);
      await loadDashboard();
    } catch (error) {
      setLoginError(error.message || 'Something went wrong. Please try again.');
    } finally {
      setLoggingIn(false);
    }
  };

  const resetShowForm = () => {
    setEditShowId('');
    setShowMovieId('');
    setShowScreenId('');
    setShowDate('');
    setShowPrice('');
    setShowStart('');
    setShowEnd('');
  };

  const handleSaveShow = async (event) => {
    event.preventDefault();
    setShowError('');
    const data = {
      movieId: Number(showMovieId),
      screenId: Number(showScreenId),
      showDate,
      ticketPrice: Number(showPrice),
      startTime: showStart,
      endTime: showEnd || null,
    };
    try {
      if (editShowId) {
        await PortalAPI.updateShow(editShowId, data);
      } else {
        await PortalAPI.addShow(data);
      }
      resetShowForm();
      await Promise.all([loadShows(), PortalAPI.dashboard().then(setDashboard)]);
    } catch (error) {
      setShowError(error.message || 'Something went wrong. Please try again.');
    }
  };

  const handleDeleteShow = async (id) => {
    if (!window.confirm('Remove this showtime? Shows with bookings cannot be removed.')) return;
    try {
      await PortalAPI.deleteShow(id);
      await loadShows();
    } catch (error) {
      setShowError(error.message || 'Something went wrong. Please try again.');
    }
  };

  const resetScreenForm = () => {
    setEditScreenId('');
    setScreenName('');
    setScreenSeats('');
    setTierRows([]);
    setBookingRules({ ...DEFAULT_BOOKING_RULES });
    setBlockedSeats([]);
  };

  const handleEditScreen = (screen) => {
    setEditScreenId(String(screen.id));
    setScreenName(screen.name || '');
    setScreenSeats(String(screen.totalSeats || ''));
    setScreenError('');
    if (!screen.seatLayoutJson) {
      setTierRows([]);
      setBookingRules({ ...DEFAULT_BOOKING_RULES });
      setBlockedSeats([]);
    } else {
      try {
        const layout = JSON.parse(screen.seatLayoutJson);
        setBookingRules({ ...DEFAULT_BOOKING_RULES, ...(layout.bookingRules || {}) });
        setBlockedSeats(Array.isArray(layout.blockedSeats) ? layout.blockedSeats : []);
        setTierRows(
          (layout.tiers || []).map((tier, idx) => ({
            key: `tier-${Date.now()}-${idx}`,
            name: tier.name || '',
            rowsText: (tier.rows || []).join(', '),
            seatsPerRow: tier.seatsPerRow || 10,
            price: tier.price ?? '',
            color: tier.color || '#2563eb',
          }))
        );
      } catch {
        setScreenError(
          'This screen has an unreadable saved layout. Ask the platform administrator to review it before changing row prices.'
        );
      }
    }
    screenFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleSaveScreen = async (event) => {
    event.preventDefault();
    setScreenError('');
    const layout = validateAndBuildTierLayout(tierRows, screenSeats, bookingRules, blockedSeats);
    if (layout.error) {
      setScreenError(layout.error);
      return;
    }
    const data = {
      name: screenName.trim(),
      totalSeats: Number(screenSeats),
      seatLayoutJson: layout.seatLayoutJson,
    };
    try {
      if (editScreenId) {
        await PortalAPI.updateScreen(editScreenId, data);
      } else {
        await PortalAPI.addScreen(data);
      }
      resetScreenForm();
      await Promise.all([loadScreens(), loadShows()]);
    } catch (error) {
      setScreenError(error.message || 'Something went wrong. Please try again.');
    }
  };

  const addTierRow = () => {
    setTierRows((prev) => [
      ...prev,
      {
        key: `tier-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: '',
        rowsText: '',
        seatsPerRow: 10,
        price: '',
        color: '#2563eb',
      },
    ]);
  };

  const updateTierRow = (index, field, value) => {
    setTierRows((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row))
    );
  };

  const removeTierRow = (index) => {
    setTierRows((prev) => prev.filter((_, idx) => idx !== index));
  };

  const assignedSeats = screens.reduce((sum, s) => sum + Number(s.totalSeats || 0), 0);

  return (
    <Layout bodyClass="portal-page">
      <main className="portal-shell">
        {!authenticated ? (
          <section className="portal-split" id="theatre-manager-login-view">
            <aside className="portal-story">
              <p className="eyebrow" style={{ color: '#bfdbfe' }}>
                THEATRE PARTNER PORTAL
              </p>
              <h1>Your theatre. Your show schedule.</h1>
              <p>
                Sign in with the manager account created during theatre registration. Access is
                enabled after Tixify approves the theatre.
              </p>
              <ul className="portal-story-list">
                <li>Manage your screens and seat layouts</li>
                <li>Set show times and ticket prices</li>
                <li>Review bookings and occupancy</li>
              </ul>
            </aside>

            <section className="portal-form-panel">
              <p className="eyebrow">MANAGER SIGN IN</p>
              <h2>Welcome back</h2>
              <p>Use your dedicated theatre manager credentials.</p>
              <form
                id="theatre-manager-login-form"
                className="portal-form"
                onSubmit={handleLogin}
              >
                <div className="form-group">
                  <label htmlFor="theatre-manager-email">Email</label>
                  <input
                    id="theatre-manager-email"
                    type="email"
                    autoComplete="username"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="theatre-manager-password">Password</label>
                  <input
                    id="theatre-manager-password"
                    type="password"
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                  />
                </div>
                <p
                  className="portal-form-error"
                  id="theatre-manager-login-error"
                  aria-live="polite"
                >
                  {loginError}
                </p>
                <button
                  className="btn btn-primary btn-block"
                  id="theatre-manager-login-submit"
                  type="submit"
                  disabled={loggingIn}
                >
                  {loggingIn ? 'Signing in…' : 'Sign in to theatre portal'}
                </button>
              </form>
            </section>
          </section>
        ) : (
          <section id="theatre-manager-dashboard">
            <header className="portal-dashboard-head">
              <div>
                <p className="eyebrow">THEATRE MANAGER</p>
                <h1 id="theatre-manager-title">{dashboard?.theatreName || 'Your theatre'}</h1>
                <p id="theatre-manager-city">{dashboard?.cityName || ''}</p>
              </div>
              <span className="portal-status active" id="theatre-manager-status">
                {dashboard?.status || 'ACTIVE'}
              </span>
            </header>

            <div className="portal-stat-grid" id="theatre-manager-stats">
              <article className="portal-stat">
                <span>Screens</span>
                <strong>{dashboard?.screenCount ?? 0}</strong>
              </article>
              <article className="portal-stat">
                <span>Upcoming shows</span>
                <strong>{dashboard?.activeShows ?? 0}</strong>
              </article>
              <article className="portal-stat">
                <span>Bookings</span>
                <strong>{dashboard?.bookings ?? 0}</strong>
              </article>
              <article className="portal-stat">
                <span>Paid revenue</span>
                <strong>{moneyText(dashboard?.revenue)}</strong>
              </article>
            </div>

            <div className="portal-tabs" role="tablist" aria-label="Theatre management sections">
              {[
                ['shows', 'Showtimes'],
                ['screens', 'Screens'],
                ['bookings', 'Bookings'],
              ].map(([key, label]) => (
                <button
                  key={key}
                  className="portal-tab"
                  type="button"
                  role="tab"
                  aria-selected={activeTab === key}
                  onClick={() => setActiveTab(key)}
                >
                  {label}
                </button>
              ))}
            </div>

            <section className="portal-panel" hidden={activeTab !== 'shows'}>
              <div className="portal-panel-heading">
                <h2>Manage showtimes</h2>
                <span className="portal-form-hint">
                  Show prices are set here and validated on the server.
                </span>
              </div>
              <form
                id="theatre-show-form"
                ref={showFormRef}
                className="portal-form"
                onSubmit={handleSaveShow}
              >
                <div className="portal-form-grid">
                  <div className="form-group">
                    <label htmlFor="theatre-show-movie">Movie</label>
                    <select
                      id="theatre-show-movie"
                      value={showMovieId}
                      onChange={(e) => setShowMovieId(e.target.value)}
                      required
                    >
                      <option value="">Choose movie</option>
                      {movies.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label htmlFor="theatre-show-screen">Screen</label>
                    <select
                      id="theatre-show-screen"
                      value={showScreenId}
                      onChange={(e) => setShowScreenId(e.target.value)}
                      required
                    >
                      <option value="">Choose screen</option>
                      {screens.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} · {s.totalSeats} seats
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label htmlFor="theatre-show-date">Date</label>
                    <input
                      id="theatre-show-date"
                      type="date"
                      value={showDate}
                      onChange={(e) => setShowDate(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="theatre-show-price">Ticket price (INR)</label>
                    <input
                      id="theatre-show-price"
                      type="number"
                      min={1}
                      step="0.01"
                      value={showPrice}
                      onChange={(e) => setShowPrice(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="theatre-show-start">Start time</label>
                    <input
                      id="theatre-show-start"
                      type="time"
                      value={showStart}
                      onChange={(e) => setShowStart(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="theatre-show-end">End time</label>
                    <input
                      id="theatre-show-end"
                      type="time"
                      value={showEnd}
                      onChange={(e) => setShowEnd(e.target.value)}
                    />
                  </div>
                </div>
                <p className="portal-form-error" id="theatre-show-error" aria-live="polite">
                  {showError}
                </p>
                <div style={{ display: 'flex', gap: '.6rem', flexWrap: 'wrap' }}>
                  <button className="btn btn-primary" id="theatre-show-save" type="submit">
                    {editShowId ? 'Save changes' : 'Add show'}
                  </button>
                  <button
                    className="btn btn-outline"
                    id="theatre-show-cancel-edit"
                    type="button"
                    hidden={!editShowId}
                    onClick={resetShowForm}
                  >
                    Cancel edit
                  </button>
                </div>
              </form>

              <div className="portal-list" id="theatre-shows-list" style={{ marginTop: '1rem' }}>
                {shows.length === 0 ? (
                  <div className="portal-empty">
                    No showtimes yet. Add a show using the form above.
                  </div>
                ) : (
                  shows.map((show) => {
                    const occupancy = occupancies[show.id];
                    const percent = Number(occupancy?.occupancyPercentage || 0);
                    const occupancyClass =
                      percent > 75 ? 'high' : percent > 40 ? 'moderate' : 'low';
                    const occupancyLabel = occupancy
                      ? `${percent}% full · ${occupancy.bookedSeats}/${occupancy.totalSeats} seats`
                      : 'Occupancy unavailable';

                    return (
                      <article key={show.id} className="portal-row-card">
                        <div>
                          <h3>{show.movie?.title || 'Movie'}</h3>
                          <p>
                            {show.screen?.name || 'Screen'} · {dateText(show.showDate)} ·{' '}
                            {show.startTime || ''} · {moneyText(show.ticketPrice)}
                          </p>
                          <span className={`portal-occupancy ${occupancyClass}`}>
                            {occupancyLabel}
                          </span>
                        </div>
                        <div className="portal-row-actions">
                          <button
                            className="btn btn-outline btn-sm"
                            type="button"
                            onClick={() => {
                              setEditShowId(String(show.id));
                              setShowMovieId(String(show.movie?.id || ''));
                              setShowScreenId(String(show.screen?.id || ''));
                              setShowDate(show.showDate || '');
                              setShowPrice(String(show.ticketPrice || ''));
                              setShowStart(show.startTime || '');
                              setShowEnd(show.endTime || '');
                              showFormRef.current?.scrollIntoView({
                                behavior: 'smooth',
                                block: 'center',
                              });
                            }}
                          >
                            Edit
                          </button>
                          <button
                            className="btn btn-outline btn-sm"
                            type="button"
                            onClick={() => handleDeleteShow(show.id)}
                          >
                            Remove
                          </button>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </section>

            <section className="portal-panel" hidden={activeTab !== 'screens'}>
              <div className="portal-panel-heading">
                <h2>Your screens</h2>
                <span className="portal-form-hint" id="theatre-screen-capacity">
                  {dashboard
                    ? `${screens.length} of ${dashboard.totalScreens} screens · ${assignedSeats} of ${dashboard.seatingCapacity} seats assigned`
                    : ''}
                </span>
              </div>
              <form
                id="theatre-screen-form"
                ref={screenFormRef}
                className="portal-form"
                onSubmit={handleSaveScreen}
              >
                <div className="portal-form-grid">
                  <div className="form-group">
                    <label htmlFor="theatre-screen-name">Screen name</label>
                    <input
                      id="theatre-screen-name"
                      required
                      maxLength={80}
                      value={screenName}
                      onChange={(e) => setScreenName(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="theatre-screen-seats">Seat count</label>
                    <input
                      id="theatre-screen-seats"
                      type="number"
                      min={1}
                      max={400}
                      required
                      readOnly={Boolean(editScreenId)}
                      value={screenSeats}
                      onChange={(e) => setScreenSeats(e.target.value)}
                    />
                  </div>
                </div>

                <ScreenTierEditor
                  tierRows={tierRows}
                  totalSeats={screenSeats}
                  bookingRules={bookingRules}
                  blockedSeats={blockedSeats}
                  onAddRow={addTierRow}
                  onUpdateRow={updateTierRow}
                  onRemoveRow={removeTierRow}
                />

                <p className="portal-form-hint">
                  Layout rules are checked by the server when a customer starts checkout.
                </p>
                <p className="portal-form-error" id="theatre-screen-error" aria-live="polite">
                  {screenError}
                </p>
                <div style={{ display: 'flex', gap: '.6rem', flexWrap: 'wrap' }}>
                  <button className="btn btn-primary" id="theatre-screen-save" type="submit">
                    {editScreenId ? 'Save screen name' : 'Add screen'}
                  </button>
                  <button
                    className="btn btn-outline"
                    id="theatre-screen-cancel-edit"
                    type="button"
                    hidden={!editScreenId}
                    onClick={resetScreenForm}
                  >
                    Cancel edit
                  </button>
                </div>
              </form>

              <div
                className="portal-list"
                id="theatre-screens-list"
                style={{ marginTop: '1rem' }}
              >
                {screens.length === 0 ? (
                  <div className="portal-empty">
                    Add your first screen to start scheduling shows.
                  </div>
                ) : (
                  screens.map((screen) => (
                    <article key={screen.id} className="portal-row-card">
                      <div>
                        <h3>{screen.name}</h3>
                        <p>
                          {screen.totalSeats} seats · Screen ID {screen.id}
                        </p>
                      </div>
                      <div className="portal-row-actions">
                        <span className="portal-status active">READY</span>
                        <button
                          className="btn btn-outline btn-sm"
                          type="button"
                          onClick={() => handleEditScreen(screen)}
                        >
                          Rename
                        </button>
                      </div>
                    </article>
                  ))
                )}
              </div>
            </section>

            <section className="portal-panel" hidden={activeTab !== 'bookings'}>
              <div className="portal-panel-heading">
                <h2>Customer bookings</h2>
              </div>
              <div className="portal-table-wrap">
                <table className="portal-table">
                  <thead>
                    <tr>
                      <th>Customer</th>
                      <th>Movie / show</th>
                      <th>Seats</th>
                      <th>Payment</th>
                      <th>Total</th>
                    </tr>
                  </thead>
                  <tbody id="theatre-bookings-list">
                    {bookingsError ? (
                      <tr>
                        <td colSpan={5}>{bookingsError}</td>
                      </tr>
                    ) : (
                      bookings.map((b, idx) => (
                        <tr key={b.id || idx}>
                          <td>
                            {b.customerName}
                            <br />
                            <small>{b.customerEmail}</small>
                          </td>
                          <td>
                            {b.movieTitle}
                            <br />
                            <small>
                              {b.screenName} · {dateText(b.showDate)} {b.showTime || ''}
                            </small>
                          </td>
                          <td>{(b.seats || []).join(', ')}</td>
                          <td>{b.paymentStatus || b.bookingStatus}</td>
                          <td>{moneyText(b.totalPrice)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              <div
                className="portal-empty"
                id="theatre-bookings-empty"
                hidden={Boolean(bookingsError) || bookings.length > 0}
              >
                No bookings for this theatre yet.
              </div>
            </section>
          </section>
        )}
      </main>
    </Layout>
  );
}
