import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

export function HomeSpotlight({
  movies = [],
  cityName = '',
  noCityShowtimes = false,
  hidden = false,
  onTrackView,
}) {
  const spotlightMovies = movies.slice(0, 5);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    setIndex(0);
  }, [movies.length, cityName]);

  useEffect(() => {
    if (hidden || spotlightMovies.length <= 1) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % spotlightMovies.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [hidden, spotlightMovies.length]);

  if (hidden || !spotlightMovies.length) {
    return (
      <section className="home-spotlight container" id="home-spotlight" aria-label="Tixify spotlight" hidden />
    );
  }

  const safeIndex = index % spotlightMovies.length;
  const movie = spotlightMovies[safeIndex];

  const step = (delta) => {
    setIndex((prev) => (prev + delta + spotlightMovies.length) % spotlightMovies.length);
  };

  return (
    <section className="home-spotlight container" id="home-spotlight" aria-label="Tixify spotlight">
      <div className="spotlight-backdrop">
        {movie.posterUrl ? <img src={movie.posterUrl} alt="" aria-hidden="true" /> : null}
      </div>
      <div className="spotlight-content">
        <span className="spotlight-tag">
          <i /> TIXIFY SPOTLIGHT
        </span>
        <p className="eyebrow">
          {cityName || 'YOUR CITY'} · {movie.language || 'CINEMA'}
        </p>
        <h2>{movie.title}</h2>
        <p>{movie.description || 'See movie details and available showtimes.'}</p>
        <Link
          className="btn btn-primary"
          to={`/movie-detail?id=${encodeURIComponent(movie.id)}`}
          onClick={() => onTrackView?.(movie)}
        >
          {noCityShowtimes ? 'Explore movie' : 'View showtimes'} <span aria-hidden="true">→</span>
        </Link>
      </div>
      <div className="spotlight-controls">
        <button
          type="button"
          className="spotlight-arrow"
          aria-label="Previous spotlight"
          onClick={() => step(-1)}
        >
          ‹
        </button>
        <span>
          {String(safeIndex + 1).padStart(2, '0')} /{' '}
          {String(spotlightMovies.length).padStart(2, '0')}
        </span>
        <button
          type="button"
          className="spotlight-arrow"
          aria-label="Next spotlight"
          onClick={() => step(1)}
        >
          ›
        </button>
      </div>
    </section>
  );
}
