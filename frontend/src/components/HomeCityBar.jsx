import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCity } from '../context/CityContext';
import { useToast } from '../context/ToastContext';

export function HomeCityBar({ onCityChange }) {
  const { cities, selectedCity, selectCity, loadingCities } = useCity();
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const pickerRef = useRef(null);
  const searchRef = useRef(null);
  const triggerRef = useRef(null);

  const normalizedQuery = query.trim().toLocaleLowerCase();
  const filteredCities = cities.filter((city) =>
    city.name.toLocaleLowerCase().includes(normalizedQuery)
  );
  const showAllOption = 'all maharashtra'.includes(normalizedQuery);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    const timer = setTimeout(() => searchRef.current?.focus(), 0);
    return () => clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event) => {
      if (pickerRef.current && !pickerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const chooseCity = (city) => {
    selectCity(city);
    setOpen(false);
    setQuery('');
    showToast(
      city?.name ? `Browsing in ${city.name}` : 'Browsing all Maharashtra cities',
      'info'
    );
    onCityChange?.(city);
  };

  const currentLabel = loadingCities
    ? 'Finding your city…'
    : cities.length === 0
      ? 'No cities available'
      : selectedCity?.name || 'All Maharashtra';

  const triggerLabel = loadingCities
    ? 'Loading cities…'
    : cities.length === 0
      ? 'No cities available'
      : selectedCity?.name || 'All Maharashtra';

  return (
    <>
      <div className="city-bar home-city-bar" id="city-bar">
        <div className="home-city-control">
          <span className="home-city-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="M19 10.2c0 5.1-7 11-7 11s-7-5.9-7-11a7 7 0 1 1 14 0Z"
                stroke="currentColor"
                strokeWidth="1.7"
              />
              <circle cx="12" cy="10" r="2.4" stroke="currentColor" strokeWidth="1.7" />
            </svg>
          </span>
          <span className="home-city-copy">
            <span className="home-city-label">YOUR LOCATION</span>
            <strong id="home-city-current">{currentLabel}</strong>
          </span>
          <span className="home-city-separator" aria-hidden="true" />
          <div className="home-city-picker" id="home-city-picker" ref={pickerRef}>
            <span className="home-city-select-label">Browse in</span>
            <button
              ref={triggerRef}
              className="home-city-trigger"
              id="home-city-trigger"
              type="button"
              aria-haspopup="listbox"
              aria-expanded={open}
              aria-controls="home-city-menu"
              disabled={loadingCities || cities.length === 0}
              onClick={() => setOpen((prev) => !prev)}
            >
              <span id="home-city-selected">{triggerLabel}</span>
              <span className="home-city-chevron" aria-hidden="true">
                ⌄
              </span>
            </button>
            <div className="home-city-menu" id="home-city-menu" hidden={!open}>
              <label className="home-city-search-wrap" htmlFor="home-city-search">
                <span aria-hidden="true">⌕</span>
                <input
                  ref={searchRef}
                  type="search"
                  id="home-city-search"
                  placeholder="Search a city…"
                  autoComplete="off"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
              <div
                className="home-city-options"
                id="home-city-options"
                role="listbox"
                aria-label="Available cities"
              >
                {showAllOption && (
                  <button
                    type="button"
                    className={`home-city-option${!selectedCity ? ' is-selected' : ''}`}
                    role="option"
                    aria-selected={!selectedCity}
                    onClick={() => chooseCity(null)}
                  >
                    <span>All Maharashtra</span>
                    <span className="home-city-option-check" aria-hidden="true" />
                  </button>
                )}
                {filteredCities.map((city) => {
                  const active = Number(selectedCity?.id) === Number(city.id);
                  return (
                    <button
                      key={city.id}
                      type="button"
                      className={`home-city-option${active ? ' is-selected' : ''}`}
                      role="option"
                      aria-selected={active}
                      onClick={() => chooseCity(city)}
                    >
                      <span>{city.name}</span>
                      <span className="home-city-option-check" aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
              {!showAllOption && filteredCities.length === 0 && (
                <p className="home-city-empty" id="home-city-empty">
                  No cities match your search.
                </p>
              )}
            </div>
          </div>
          <span className="home-city-note">
            <i /> LOCAL SHOWS &amp; THEATRES
          </span>
        </div>
      </div>
      <Link
        className="partner-join-link"
        to="/theatre-registration"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Register your theatre with Tixify"
      >
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M3.5 20.5h17M5 20V8.5h14V20M8 8.5V5h8v3.5M8 12h2m4 0h2m-8 3h2m4 0h2m-4 5v-4h3v4"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span>Register theatre</span>
      </Link>
    </>
  );
}
