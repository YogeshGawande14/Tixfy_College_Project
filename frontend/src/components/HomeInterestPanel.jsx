import { useMemo } from 'react';
import { languageLabel } from '../utils/formatters';

export function HomeInterestPanel({
  movies = [],
  selectedGenres = [],
  selectedLanguages = [],
  onToggle,
  onClear,
}) {
  const genres = useMemo(
    () =>
      [
        ...new Set(
          movies.flatMap((movie) =>
            String(movie.genre || '')
              .split(/[,/|]/)
              .map((v) => v.trim())
              .filter(Boolean)
          )
        ),
      ].sort((a, b) => a.localeCompare(b)),
    [movies]
  );

  const languages = useMemo(
    () =>
      [...new Set(movies.map((movie) => String(movie.language || '').trim()).filter(Boolean))].sort(
        (a, b) => a.localeCompare(b)
      ),
    [movies]
  );

  const isSelected = (list, value) =>
    list.some((item) => item.toLocaleLowerCase() === value.toLocaleLowerCase());

  return (
    <section className="home-interest-panel container" aria-labelledby="interest-title">
      <div className="interest-heading">
        <div>
          <p className="eyebrow">MAKE IT YOURS</p>
          <h2 id="interest-title">Pick your interests</h2>
          <p>Choose genres and languages to personalize your movie picks.</p>
        </div>
        <button type="button" className="btn btn-sm btn-outline" id="clear-interests" onClick={onClear}>
          Clear
        </button>
      </div>

      <div className="interest-group">
        <strong>Genres</strong>
        <div className="interest-options" id="interest-genres" aria-label="Choose genres">
          {genres.length > 0 ? (
            genres.map((value) => {
              const active = isSelected(selectedGenres, value);
              return (
                <button
                  key={value}
                  type="button"
                  className={`interest-chip${active ? ' is-active' : ''}`}
                  aria-pressed={active}
                  onClick={() => onToggle('genres', value)}
                >
                  {value}
                </button>
              );
            })
          ) : (
            <span className="interest-empty">Add movies to see choices here.</span>
          )}
        </div>
      </div>

      <div className="interest-group">
        <strong>Languages</strong>
        <div className="interest-options" id="interest-languages" aria-label="Choose languages">
          {languages.length > 0 ? (
            languages.map((value) => {
              const active = isSelected(selectedLanguages, value);
              return (
                <button
                  key={value}
                  type="button"
                  className={`interest-chip${active ? ' is-active' : ''}`}
                  aria-pressed={active}
                  onClick={() => onToggle('languages', value)}
                >
                  {languageLabel(value)}
                </button>
              );
            })
          ) : (
            <span className="interest-empty">Add movies to see choices here.</span>
          )}
        </div>
      </div>
    </section>
  );
}
