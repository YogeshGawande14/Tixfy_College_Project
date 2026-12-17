import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookingAPI, ShowAPI } from '../api';
import { EmptyState, Layout, LoadingSpinner, MovieCard } from '../components';
import { HomeCityBar } from '../components/HomeCityBar';
import { HomeHero } from '../components/HomeHero';
import { HomeInterestPanel } from '../components/HomeInterestPanel';
import { HomeSpotlight } from '../components/HomeSpotlight';
import { useAuth } from '../context/AuthContext';
import { useCity } from '../context/CityContext';
import { useToast } from '../context/ToastContext';
import { useMovies } from '../hooks/useMovies';
import { languageKey, languageLabel } from '../utils/formatters';
import { TixifyRecommendations } from '../utils/recommendations';

export function HomePage() {
  const { customerUser } = useAuth();
  const { selectedCity } = useCity();
  const { showToast } = useToast();
  const { movies: allMovies, loading: loadingMovies, error: moviesError } = useMovies();

  const [cityMovieIds, setCityMovieIds] = useState(null);
  const [homeLanguage, setHomeLanguage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [interestTick, setInterestTick] = useState(0);

  useEffect(() => {
    if (!customerUser?.id) return;
    BookingAPI.getByUser()
      .then((bookings) => TixifyRecommendations.syncBookings(bookings))
      .catch(() => {});
  }, [customerUser?.id]);

  useEffect(() => {
    let cancelled = false;
    if (!selectedCity?.id) {
      setCityMovieIds(null);
      return;
    }
    ShowAPI.getUpcomingByCity(selectedCity.id)
      .then((shows) => {
        if (cancelled) return;
        const ids = new Set(
          (Array.isArray(shows) ? shows : []).map((show) => show.movie?.id).filter(Boolean)
        );
        setCityMovieIds(ids);
      })
      .catch(() => {
        if (cancelled) return;
        setCityMovieIds(null);
        showToast('Showtimes could not be loaded; showing the full movie catalogue.', 'error');
      });
    return () => {
      cancelled = true;
    };
  }, [selectedCity?.id, showToast]);

  const cityMovies = useMemo(() => {
    if (!cityMovieIds) return allMovies;
    return allMovies.filter((movie) => cityMovieIds.has(movie.id));
  }, [allMovies, cityMovieIds]);

  const hasNoCityShows = Boolean(selectedCity && cityMovieIds && cityMovies.length === 0);
  const availableMovies = hasNoCityShows ? allMovies : cityMovies;
  const featuredMovie = availableMovies[0] || allMovies[0] || null;

  const languages = useMemo(
    () =>
      [...new Set(availableMovies.map((m) => languageKey(m.language)).filter(Boolean))].sort(
        (a, b) => a.localeCompare(b)
      ),
    [availableMovies]
  );

  const normalizedSearch = searchQuery.trim().toLocaleLowerCase();

  const displayedMovies = useMemo(() => {
    let list = homeLanguage
      ? availableMovies.filter((m) => languageKey(m.language) === homeLanguage)
      : availableMovies;
    if (normalizedSearch) {
      list = list.filter((m) =>
        [m.title, m.genre, m.language, m.description]
          .filter(Boolean)
          .some((val) => String(val).toLocaleLowerCase().includes(normalizedSearch))
      );
    }
    return list;
  }, [availableMovies, homeLanguage, normalizedSearch]);

  const languageSections = useMemo(
    () =>
      languages
        .map((language) => ({
          language,
          group: availableMovies.filter((m) => languageKey(m.language) === language),
        }))
        .filter((item) => item.group.length > 1),
    [languages, availableMovies]
  );

  const selectedGenres = useMemo(
    () => TixifyRecommendations.getSelected('genres'),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [interestTick, customerUser?.id]
  );

  const selectedLanguages = useMemo(
    () => TixifyRecommendations.getSelected('languages'),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [interestTick, customerUser?.id]
  );

  const recommendedPicks = useMemo(
    () => TixifyRecommendations.rank(availableMovies, null, 8),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [availableMovies, interestTick, customerUser?.id]
  );

  const hasTaste = TixifyRecommendations.hasTaste();

  const handleToggleInterest = useCallback((type, value) => {
    TixifyRecommendations.toggle(type, value);
    setInterestTick((t) => t + 1);
  }, []);

  const handleClearInterests = useCallback(() => {
    TixifyRecommendations.clear();
    setInterestTick((t) => t + 1);
  }, []);

  const handleTrackView = useCallback((movie) => {
    if (movie) TixifyRecommendations.trackViewed(movie);
  }, []);

  const sectionTitle = normalizedSearch
    ? `Search results · ${displayedMovies.length}`
    : hasNoCityShows
      ? `Explore movies · no upcoming shows in ${selectedCity.name}`
      : selectedCity
        ? `Now showing in ${selectedCity.name}`
        : 'Now showing';

  return (
    <Layout bodyClass="page-home" navRightSlot={<HomeCityBar />}>
      <HomeHero
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        allMovies={allMovies}
        featuredMovie={featuredMovie}
        onTrackView={handleTrackView}
      />

      <HomeSpotlight
        movies={availableMovies}
        cityName={selectedCity?.name}
        noCityShowtimes={hasNoCityShows}
        hidden={Boolean(normalizedSearch)}
        onTrackView={handleTrackView}
      />

      <HomeInterestPanel
        movies={allMovies}
        selectedGenres={selectedGenres}
        selectedLanguages={selectedLanguages}
        onToggle={handleToggleInterest}
        onClear={handleClearInterests}
      />

      <div className="container">
        <div className="home-section-heading">
          <div>
            <p className="eyebrow">ON THE BIG SCREEN</p>
            <h2 className="section-title" id="home-movies-title">
              {sectionTitle}
            </h2>
          </div>
          <Link className="home-see-all" to="/movies">
            Explore all movies
          </Link>
        </div>

        <div
          className="home-language-filters"
          id="home-language-filters"
          aria-label="Filter by language"
        >
          {['', ...languages].map((lang) => (
            <button
              key={lang || 'all'}
              type="button"
              className={`language-chip${homeLanguage === lang ? ' is-active' : ''}`}
              onClick={() => setHomeLanguage(lang)}
            >
              {lang ? languageLabel(lang) : 'All languages'}
            </button>
          ))}
        </div>

        <div className="grid grid-4" id="movies-grid">
          {loadingMovies ? (
            <LoadingSpinner />
          ) : moviesError ? (
            <EmptyState message="Could not load movies. Is the backend running?" />
          ) : displayedMovies.length === 0 ? (
            <EmptyState message="No movies found" />
          ) : (
            displayedMovies.map((movie) => (
              <div key={movie.id} onClick={() => handleTrackView(movie)}>
                <MovieCard movie={movie} />
              </div>
            ))
          )}
        </div>
      </div>

      <div
        className="container home-language-sections"
        id="home-language-sections"
        hidden={Boolean(normalizedSearch)}
      >
        {languageSections.map(({ language, group }) => (
          <section key={language} className="home-language-row">
            <div className="home-section-heading">
              <div>
                <p className="eyebrow">DISCOVER BY LANGUAGE</p>
                <h2>{languageLabel(language)} movies</h2>
              </div>
              <Link
                className="home-see-all"
                to={`/movies?language=${encodeURIComponent(languageLabel(language))}`}
              >
                See all
              </Link>
            </div>
            <div className="home-poster-rail">
              {group.map((movie) => (
                <div key={movie.id} onClick={() => handleTrackView(movie)}>
                  <MovieCard movie={movie} showDescription={false} />
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>

      <section
        className="container home-recommendations"
        id="home-recommendations"
        aria-labelledby="recommendations-title"
        hidden={Boolean(normalizedSearch) || recommendedPicks.length === 0}
      >
        <div className="home-section-heading">
          <div>
            <p className="eyebrow">PICKED FOR YOU</p>
            <h2 className="section-title" id="recommendations-title">
              Recommended For You
            </h2>
            <p className="recommendation-hint" id="recommendation-hint">
              {hasTaste
                ? 'Based on your selected interests and the movies you have viewed or booked.'
                : 'Choose a genre or language above to make these picks more personal.'}
            </p>
          </div>
        </div>
        <div className="grid grid-4" id="recommendations-grid">
          {recommendedPicks.map((movie) => (
            <div key={movie.id} onClick={() => handleTrackView(movie)}>
              <MovieCard movie={movie} showDescription={false} />
            </div>
          ))}
        </div>
      </section>

      <footer className="partner-footer">
        <div>
          <strong>Partner with Tixify</strong>
          <p>Bring your cinema and showtimes to moviegoers in your city.</p>
        </div>
        <nav aria-label="Theatre partner portals">
          <Link to="/theatre-registration" target="_blank" rel="noopener noreferrer">
            Register a theatre
          </Link>
          <Link to="/theatre-admin" target="_blank" rel="noopener noreferrer">
            Theatre partner login
          </Link>
          <Link to="/super-admin" target="_blank" rel="noopener noreferrer">
            Tixify Super Admin
          </Link>
        </nav>
      </footer>
    </Layout>
  );
}
