import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ShowAPI } from '../api';
import { CityPicker, Layout, MovieCard } from '../components';
import { useCity } from '../context/CityContext';
import { useMovies } from '../hooks/useMovies';
import { TixifyLanguages, languageKey, languageLabel } from '../utils/formatters';

export function MoviesPage() {
  const [searchParams] = useSearchParams();
  const { cities, selectedCity, selectCity } = useCity();
  const { movies: allMovies, loading, error, reload } = useMovies();

  const [search, setSearch] = useState(() => searchParams.get('search') || '');
  const [genreFilter, setGenreFilter] = useState('');
  const [langFilter, setLangFilter] = useState(() => searchParams.get('language') || '');
  const [cityMovieIds, setCityMovieIds] = useState(null);
  const [cityError, setCityError] = useState(false);

  const loadCityShows = useCallback(async (cityId) => {
    if (!cityId) {
      setCityMovieIds(null);
      setCityError(false);
      return;
    }
    setCityError(false);
    try {
      const shows = await ShowAPI.getUpcomingByCity(cityId);
      setCityMovieIds(
        new Set((Array.isArray(shows) ? shows : []).map((s) => s.movie?.id).filter(Boolean))
      );
    } catch {
      setCityMovieIds(null);
      setCityError(true);
    }
  }, []);

  useEffect(() => {
    loadCityShows(selectedCity?.id || '');
  }, [selectedCity?.id, loadCityShows]);

  const genres = useMemo(
    () =>
      [...new Set(allMovies.map((m) => m.genre).filter(Boolean))].sort((a, b) =>
        a.localeCompare(b)
      ),
    [allMovies]
  );

  const languages = useMemo(() => {
    const keys = [
      ...new Set(
        [...TixifyLanguages, ...allMovies.map((m) => languageLabel(m.language))]
          .map(languageKey)
          .filter(Boolean)
      ),
    ].sort((a, b) => a.localeCompare(b));
    return keys.map(languageLabel);
  }, [allMovies]);

  const filteredMovies = useMemo(() => {
    let list = allMovies;
    if (selectedCity?.id && cityMovieIds) {
      list = list.filter((m) => cityMovieIds.has(m.id));
    }
    const q = search.trim().toLocaleLowerCase();
    if (q) {
      list = list.filter((m) =>
        [m.title, m.genre, m.language, m.description]
          .filter(Boolean)
          .some((val) => String(val).toLocaleLowerCase().includes(q))
      );
    }
    if (genreFilter) {
      list = list.filter((m) => m.genre === genreFilter);
    }
    if (langFilter) {
      list = list.filter((m) => languageKey(m.language) === languageKey(langFilter));
    }
    return list;
  }, [allMovies, selectedCity?.id, cityMovieIds, search, genreFilter, langFilter]);

  const clearMovieFilters = () => {
    setSearch('');
    setGenreFilter('');
    setLangFilter('');
    selectCity(null);
    setCityMovieIds(null);
  };

  const hasFilters = Boolean(search.trim() || genreFilter || langFilter || selectedCity?.id);
  const noun = filteredMovies.length === 1 ? 'movie' : 'movies';

  let statusType = '';
  let statusMessage = '';
  let actionLabel = '';
  let actionHandler = null;

  if (loading) {
    statusType = 'loading';
    statusMessage = 'Loading movies…';
  } else if (error) {
    statusType = 'error';
    statusMessage = error || 'Could not load movies. Please try again.';
    actionLabel = 'Retry';
    actionHandler = reload;
  } else if (cityError) {
    statusType = 'error';
    statusMessage = 'Could not load showtimes for this city. Try again.';
    actionLabel = 'Retry';
    actionHandler = () => loadCityShows(selectedCity?.id || '');
  } else if (filteredMovies.length === 0) {
    statusType = hasFilters ? 'empty' : '';
    if (allMovies.length === 0) {
      statusMessage = 'No movies are available yet. Please check back soon.';
    } else if (selectedCity?.id && cityMovieIds?.size === 0) {
      statusMessage = `No upcoming showtimes are listed in ${selectedCity.name || 'this city'} yet. Try another city or explore all cities.`;
    } else if (hasFilters) {
      statusMessage = `No movies match${search.trim() ? ` “${search.trim()}”` : ' these filters'}. Try another search or clear the filters.`;
    } else {
      statusMessage = 'No movies are available yet. Please check back soon.';
    }
    if (hasFilters) {
      actionLabel = 'Clear filters';
      actionHandler = clearMovieFilters;
    }
  } else {
    statusType = 'results';
    statusMessage = hasFilters
      ? `${filteredMovies.length} ${noun} found${selectedCity?.id ? ' with upcoming shows in the selected city' : ''}`
      : `Showing all ${filteredMovies.length} ${noun}`;
  }

  return (
    <Layout bodyClass="page-movies">
      <section className="page-hero">
        <div className="page-hero-inner">
          <p className="eyebrow">THE MOVIE GUIDE</p>
          <h1>Find your next favourite.</h1>
          <p>
            Browse live showtimes by Maharashtra city, filter by language, and book your seats.
          </p>
          <div className="page-hero-pills">
            <span>City-wise showtimes</span>
            <span>Multiple languages</span>
            <span>Book in a few clicks</span>
          </div>
        </div>
      </section>

      <div className="container">
        <h2 className="section-title">All Movies</h2>

        <div
          style={{
            display: 'flex',
            gap: '1rem',
            marginBottom: '1.5rem',
            flexWrap: 'wrap',
            alignItems: 'center',
          }}
        >
          <input
            type="text"
            id="search"
            placeholder="Search movies..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              flex: 1,
              minWidth: '200px',
              padding: '0.7rem 1rem',
              borderRadius: '8px',
              border: '2px solid rgba(255, 255, 255, 0.1)',
              background: 'var(--bg-card)',
              color: 'var(--text)',
              fontSize: '0.95rem',
              outline: 'none',
            }}
          />

          <CityPicker
            cities={cities}
            selectedId={selectedCity?.id || ''}
            onSelect={(city) => selectCity(city)}
            allLabel="All cities"
            ariaLabel="Filter movies by city"
          />

          <select
            id="genre-filter"
            value={genreFilter}
            onChange={(e) => setGenreFilter(e.target.value)}
            style={{
              padding: '0.7rem 1rem',
              borderRadius: '8px',
              border: '2px solid rgba(255, 255, 255, 0.1)',
              background: 'var(--bg-card)',
              color: 'var(--text)',
              fontSize: '0.9rem',
              outline: 'none',
            }}
          >
            <option value="">All Genres</option>
            {genres.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          <select
            id="lang-filter"
            value={langFilter}
            onChange={(e) => setLangFilter(e.target.value)}
            style={{
              padding: '0.7rem 1rem',
              borderRadius: '8px',
              border: '2px solid rgba(255, 255, 255, 0.1)',
              background: 'var(--bg-card)',
              color: 'var(--text)',
              fontSize: '0.9rem',
              outline: 'none',
            }}
          >
            <option value="">All Languages</option>
            {languages.map((language) => (
              <option key={language} value={language}>
                {language}
              </option>
            ))}
          </select>
        </div>

        <div
          id="movie-search-status"
          className={`movie-search-status${statusType ? ` is-${statusType}` : ''}`}
          role="status"
          aria-live="polite"
        >
          <p>{statusMessage}</p>
          {actionLabel && actionHandler && (
            <button type="button" className="movie-search-clear" onClick={actionHandler}>
              {actionLabel}
            </button>
          )}
        </div>

        <div className="grid grid-4" id="movies-grid">
          {!loading &&
            !error &&
            !cityError &&
            filteredMovies.map((movie) => <MovieCard key={movie.id} movie={movie} />)}
        </div>
      </div>
    </Layout>
  );
}
