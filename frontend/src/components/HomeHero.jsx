import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { findCityByName, matchesMovieSearch, normalizeSearch } from '../utils/search';

export function HomeHero({
  searchQuery,
  onSearchChange,
  allMovies = [],
  featuredMovie = null,
  onTrackView,
  cities = [],
  onSelectCity,
}) {
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const searchWrapRef = useRef(null);

  const normalizedQuery = normalizeSearch(searchQuery);
  const matchingCity = findCityByName(cities, searchQuery);

  const matches = useMemo(() => {
    if (!normalizedQuery || !allMovies.length) return [];
    return allMovies
      .filter((movie) => matchesMovieSearch(movie, normalizedQuery))
      .sort(
        (a, b) =>
          Number(String(b.title || '').toLocaleLowerCase().startsWith(normalizedQuery)) -
          Number(String(a.title || '').toLocaleLowerCase().startsWith(normalizedQuery))
      )
      .slice(0, 5);
  }, [allMovies, normalizedQuery]);

  useEffect(() => {
    setActiveIndex(-1);
  }, [normalizedQuery]);

  useEffect(() => {
    const onPointerDown = (event) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, []);

  const goToMovieResults = () => {
    const q = searchQuery.trim();
    if (matchingCity) {
      onSelectCity?.(matchingCity);
      onSearchChange('');
      navigate('/movies');
      return;
    }
    navigate(`/movies${q ? `?search=${encodeURIComponent(q)}` : ''}`);
  };

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowDown' && matches.length > 0) {
      event.preventDefault();
      setDropdownOpen(true);
      setActiveIndex((prev) => (prev + 1) % matches.length);
    } else if (event.key === 'ArrowUp' && matches.length > 0) {
      event.preventDefault();
      setDropdownOpen(true);
      setActiveIndex((prev) => (prev - 1 + matches.length) % matches.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (activeIndex >= 0 && matches[activeIndex]) {
        const movie = matches[activeIndex];
        onTrackView?.(movie);
        navigate(`/movie-detail?id=${encodeURIComponent(movie.id)}`);
      } else {
        goToMovieResults();
      }
    } else if (event.key === 'Escape') {
      setDropdownOpen(false);
    }
  };

  const showSuggestions = dropdownOpen && Boolean(normalizedQuery) && allMovies.length > 0;

  return (
    <section className="hero">
      <div className="hero-layout">
        <div className="hero-copy">
          <p className="eyebrow">YOUR NEXT MOVIE NIGHT STARTS HERE</p>
          <h1>
            Make tonight a <span>movie night.</span>
          </h1>
          <p>
            Find the stories worth seeing, choose your seats and book a great night out in just a
            few clicks.
          </p>

          <div className="home-search" ref={searchWrapRef}>
            <div className="search-bar">
              <input
                type="search"
                id="search-input"
                placeholder="Search movies, genres or languages…"
                aria-label="Search movies, genres or languages"
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={showSuggestions}
                aria-controls="home-search-suggestions"
                aria-activedescendant={
                  activeIndex >= 0 ? `home-search-option-${activeIndex}` : undefined
                }
                autoComplete="off"
                value={searchQuery}
                onChange={(e) => {
                  onSearchChange(e.target.value);
                  setDropdownOpen(true);
                }}
                onFocus={() => {
                  if (normalizedQuery) setDropdownOpen(true);
                }}
                onKeyDown={handleKeyDown}
              />
              <button
                className="btn btn-primary"
                id="home-search-submit"
                type="button"
                onClick={goToMovieResults}
              >
                Explore movies
              </button>
            </div>

            <div
              className="home-search-suggestions"
              id="home-search-suggestions"
              role="listbox"
              aria-label="Movie search suggestions"
              hidden={!showSuggestions}
            >
              {matches.length > 0 ? (
                <>
                  {matches.map((movie, index) => (
                    <Link
                      key={movie.id}
                      className="home-search-result"
                      role="option"
                      aria-selected={index === activeIndex}
                      id={`home-search-option-${index}`}
                      to={`/movie-detail?id=${encodeURIComponent(movie.id)}`}
                      onClick={() => onTrackView?.(movie)}
                    >
                      <span className="home-search-poster">
                        {movie.posterUrl ? (
                          <img src={movie.posterUrl} alt="" loading="lazy" />
                        ) : (
                          <span aria-hidden="true">Poster</span>
                        )}
                      </span>
                      <span className="home-search-result-copy">
                        <strong>{movie.title}</strong>
                        <small>
                          {[movie.genre, movie.language].filter(Boolean).join(' · ') || 'Movie'}
                        </small>
                      </span>
                      <span className="home-search-result-arrow" aria-hidden="true">
                        View
                      </span>
                    </Link>
                  ))}
                  <Link
                    className="home-search-all"
                    to={`/movies?search=${encodeURIComponent(searchQuery.trim())}`}
                  >
                    See all results for “{searchQuery.trim()}” <span aria-hidden="true">→</span>
                  </Link>
                </>
              ) : matchingCity ? (
                <button type="button" className="home-search-all" onClick={goToMovieResults}>
                  View movies in {matchingCity.name}
                </button>
              ) : (
                <div className="home-search-no-results">
                  No matches yet. Press Enter to search the full catalogue.
                </div>
              )}
            </div>
          </div>

          <div className="hero-highlights" aria-label="Tixify highlights">
            <span>Easy seat selection</span>
            <span>Tickets in one place</span>
            <span>Cinemas near you</span>
          </div>
        </div>

        <aside className="hero-featured" id="featured-movie" aria-live="polite">
          {featuredMovie ? (
            <>
              <Link
                className="featured-poster-link"
                to={`/movie-detail?id=${encodeURIComponent(featuredMovie.id)}`}
                aria-label={`View ${featuredMovie.title}`}
                onClick={() => onTrackView?.(featuredMovie)}
              >
                <div className="featured-poster-art has-poster">
                  {featuredMovie.posterUrl ? (
                    <img src={featuredMovie.posterUrl} alt={`${featuredMovie.title} poster`} />
                  ) : (
                    <>
                      <span className="featured-orbit" />
                      <span className="featured-light" />
                      <span className="featured-film-mark">
                        TIXIFY
                        <br />
                        <b>NOW SHOWING</b>
                      </span>
                    </>
                  )}
                  <span className="featured-image-shade" />
                  <span className="featured-live-tag">
                    <i /> NOW SHOWING
                  </span>
                </div>
              </Link>
              <div className="featured-copy">
                <div>
                  <span className="featured-kicker">TONIGHT’S PICK</span>
                  <h2>{featuredMovie.title}</h2>
                  <p>
                    {[featuredMovie.genre, featuredMovie.language].filter(Boolean).join(' · ') ||
                      'A story worth seeing on the big screen'}
                  </p>
                </div>
                <Link
                  className="featured-arrow"
                  to={`/movie-detail?id=${encodeURIComponent(featuredMovie.id)}`}
                  aria-label={`Book ${featuredMovie.title}`}
                  onClick={() => onTrackView?.(featuredMovie)}
                >
                  View
                </Link>
              </div>
            </>
          ) : (
            <>
              <div className="featured-poster-art" aria-hidden="true">
                <span className="featured-orbit" />
                <span className="featured-light" />
                <span className="featured-film-mark">
                  TIXIFY
                  <br />
                  <b>NOW SHOWING</b>
                </span>
              </div>
              <div className="featured-copy">
                <span className="featured-kicker">FEATURED FILM</span>
                <h2>Pick your next favourite</h2>
                <p>Discover what’s showing in your city.</p>
              </div>
            </>
          )}
        </aside>
      </div>
    </section>
  );
}
