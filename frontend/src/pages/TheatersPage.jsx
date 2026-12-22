import { useEffect, useState } from 'react';
import { ScreenAPI, TheaterAPI } from '../api';
import { EmptyState, Layout, LoadingSpinner } from '../components';
import { useCity } from '../context/CityContext';
import { normalizeSearch } from '../utils/search';

export function TheatersPage() {
  const { cities, selectedCity, selectCity } = useCity();
  const [citySearch, setCitySearch] = useState('');
  const [theaters, setTheaters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  // Map of theaterId -> { open, loading, error, screens, loaded }
  const [screensByTheater, setScreensByTheater] = useState({});

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setErrorMessage('');
    const request = selectedCity?.id ? TheaterAPI.getByCity(selectedCity.id) : TheaterAPI.getAll();
    request
      .then((list) => {
        if (!cancelled) setTheaters(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (cancelled) return;
        setTheaters([]);
        setErrorMessage('Could not load theaters. Please refresh and try again.');
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [selectedCity?.id]);

  const handleToggleScreens = async (theaterId) => {
    const existing = screensByTheater[theaterId];
    if (existing?.open) {
      setScreensByTheater((prev) => ({
        ...prev,
        [theaterId]: { ...existing, open: false },
      }));
      return;
    }

    if (existing?.loaded) {
      setScreensByTheater((prev) => ({
        ...prev,
        [theaterId]: { ...existing, open: true },
      }));
      return;
    }

    setScreensByTheater((prev) => ({
      ...prev,
      [theaterId]: { open: true, loading: true, error: false, screens: [], loaded: false },
    }));

    try {
      const screens = await ScreenAPI.getByTheater(theaterId);
      setScreensByTheater((prev) => ({
        ...prev,
        [theaterId]: {
          open: true,
          loading: false,
          error: false,
          screens: Array.isArray(screens) ? screens : [],
          loaded: true,
        },
      }));
    } catch {
      setScreensByTheater((prev) => ({
        ...prev,
        [theaterId]: { open: true, loading: false, error: true, screens: [], loaded: false },
      }));
    }
  };

  const normalizedQuery = normalizeSearch(citySearch);
  const visibleTheaters = theaters.filter((theater) =>
    [theater.name, theater.address, theater.city?.name]
      .some((value) => normalizeSearch(value).includes(normalizedQuery))
  );
  const visibleCitiesCount = cities.filter((city) =>
    city.name.toLocaleLowerCase().includes(normalizedQuery)
  ).length;

  return (
    <Layout bodyClass="page-theaters">
      <section className="page-hero">
        <div className="page-hero-inner">
          <p className="eyebrow">CINEMAS NEAR YOU</p>
          <h1>Your city. Your cinema.</h1>
          <p>
            Choose a Maharashtra city, find a theatre and see the screens ready for your next
            big-screen experience.
          </p>
          <div className="page-hero-pills">
            <span id="theater-city-count">
              {cities.length ? `${cities.length} cities` : 'Maharashtra cities'}
            </span>
            <span>Local theatres</span>
            <span>Screen details</span>
          </div>
        </div>
      </section>

      <div className="container">
        <h2 className="section-title">Theaters</h2>

        <label className="theater-city-search-wrap" htmlFor="theater-city-search">
          <span aria-hidden="true">⌕</span>
          <input
            type="search"
            id="theater-city-search"
            placeholder="Find a city or theater…"
            autoComplete="off"
            value={citySearch}
            onChange={(e) => setCitySearch(e.target.value)}
          />
          <span id="theater-city-search-count">
            {normalizedQuery ? `${visibleCitiesCount} matches` : ''}
          </span>
        </label>

        <div
          className="city-bar theater-city-filter"
          id="city-bar"
          aria-label="Filter cinemas by city"
        >
          <button
            className={`city-chip${!selectedCity ? ' active' : ''}`}
            data-all-cities
            type="button"
            onClick={() => selectCity(null)}
          >
            All Cities
          </button>
          {cities.map((city) => {
            const hidden =
              Boolean(normalizedQuery) &&
              !city.name.toLocaleLowerCase().includes(normalizedQuery);
            const active = Number(selectedCity?.id) === Number(city.id);
            return (
              <button
                key={city.id}
                type="button"
                className={`city-chip${active ? ' active' : ''}`}
                hidden={hidden}
                onClick={() => selectCity(city)}
              >
                {city.name}
              </button>
            );
          })}
        </div>

        <div className="grid grid-3" id="theaters-grid">
          {loading ? (
            <LoadingSpinner />
          ) : errorMessage ? (
            <EmptyState message={errorMessage} />
          ) : visibleTheaters.length === 0 ? (
            <EmptyState message={normalizedQuery ? 'No theaters match your search' : 'No theaters found'} />
          ) : (
            visibleTheaters.map((t) => {
              const screenState = screensByTheater[t.id];
              const isOpen = Boolean(screenState?.open);
              return (
                <div key={t.id} className="card">
                  <div className="card-body">
                    <h3>{t.name}</h3>
                    <p>{t.address || 'N/A'}</p>
                    <p>
                      {t.city?.name || ''}, {t.city?.state || ''}
                    </p>
                  </div>
                  <div className="card-footer">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline"
                      aria-expanded={isOpen}
                      onClick={() => handleToggleScreens(t.id)}
                    >
                      {isOpen ? 'Hide Screens' : 'View Screens'}
                    </button>
                  </div>
                  <div className="theater-screens" hidden={!isOpen}>
                    {screenState?.loading && (
                      <p className="theater-screens-message">Loading screens…</p>
                    )}
                    {screenState?.error && (
                      <>
                        <p className="theater-screens-message">
                          Could not load screens. Please try again.
                        </p>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline"
                          onClick={() => handleToggleScreens(t.id)}
                        >
                          Retry
                        </button>
                      </>
                    )}
                    {screenState?.loaded && screenState.screens.length === 0 && (
                      <p className="theater-screens-message">
                        No screens have been added to this theater yet.
                      </p>
                    )}
                    {screenState?.loaded && screenState.screens.length > 0 && (
                      <>
                        <h4>Available screens</h4>
                        <div className="theater-screen-list">
                          {screenState.screens.map((screen) => (
                            <div key={screen.id} className="theater-screen-item">
                              <span className="theater-screen-name">
                                {screen.name || 'Screen'}
                              </span>
                              <span className="theater-screen-seats">
                                {screen.totalSeats ?? '—'} seats
                              </span>
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </Layout>
  );
}
