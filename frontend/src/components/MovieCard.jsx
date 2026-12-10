import { ArrowRight } from 'lucide-react';

const sampleArt = [
  'photo-1489599849927-2ee91cede3ba',
  'photo-1440404653325-ab127d49abc1',
  'photo-1517604931442-7e0c8ed2963c',
  'photo-1478720568477-152d9b164e26',
];

const imageFor = (movie, index) =>
  movie.posterUrl ||
  `https://images.unsplash.com/${sampleArt[index % sampleArt.length]}?auto=format&fit=crop&w=900&q=80`;

/** Reusable movie poster card for movie listing grids. */
export default function MovieCard({ movie, index = 0, onSelect }) {
  return (
    <article className="movie-card">
      <button className="poster-button" onClick={() => onSelect(movie)}>
        <img
          src={imageFor(movie, index)}
          alt={`${movie.title} poster`}
          onError={(e) => {
            e.currentTarget.src = `https://images.unsplash.com/${sampleArt[index % sampleArt.length]}?auto=format&fit=crop&w=900&q=80`;
          }}
        />
        <span className="poster-overlay">
          <span>BOOK TICKETS <ArrowRight size={15} /></span>
        </span>
        <span className="rating">★ {movie.rating ?? 'NEW'}</span>
      </button>
      <div className="movie-info">
        <h3>{movie.title}</h3>
        <span>{movie.genre || 'Movie'} <i>·</i> {movie.language || 'Various'}</span>
      </div>
    </article>
  );
}
