import { Link } from 'react-router-dom';

export function MovieCard({ movie, showDescription = true }) {
  return (
    <Link to={`/movie-detail?id=${encodeURIComponent(movie.id)}`} className="card movie-card">
      <div className="movie-card-poster">
        {movie.posterUrl ? (
          <img src={movie.posterUrl} alt={`${movie.title} poster`} loading="lazy" />
        ) : (
          <span className="poster-placeholder" aria-hidden="true">
            Poster unavailable
          </span>
        )}
        <span className="movie-card-overlay">
          <span>View film</span>
        </span>
      </div>

      <div className="card-body movie-card-body">
        <div className="movie-card-heading">
          <h3>{movie.title}</h3>
          {movie.rating && <span className="movie-rating">Rated {movie.rating}</span>}
        </div>

        {showDescription && (
          <p className="movie-card-description">
            {movie.description || 'Discover this film at a cinema near you.'}
          </p>
        )}

        <div className="movie-card-badges">
          {movie.genre && <span className="badge badge-genre">{movie.genre}</span>}
          {movie.language && <span className="badge badge-lang">{movie.language}</span>}
        </div>
      </div>

      <div className="card-footer movie-card-footer">
        <span>{movie.durationMinutes ? `${movie.durationMinutes} min` : 'Now showing'}</span>
        <span className="movie-card-cta">Book tickets</span>
      </div>
    </Link>
  );
}
