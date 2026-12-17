import { useEffect, useId, useMemo, useRef, useState } from 'react';

export function CityPicker({
  cities = [],
  selectedId = '',
  onSelect,
  allLabel = 'All cities',
  className = '',
  ariaLabel = 'Filter by city',
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef(null);
  const searchRef = useRef(null);
  const triggerRef = useRef(null);
  const menuId = useId();

  const selectedCity = useMemo(
    () => cities.find((city) => Number(city.id) === Number(selectedId)) || null,
    [cities, selectedId]
  );

  const choices = useMemo(
    () => [{ city: null, name: allLabel }, ...cities.map((city) => ({ city, name: city.name }))],
    [cities, allLabel]
  );

  const filteredChoices = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    if (!q) return choices;
    return choices.filter((item) => item.name.toLocaleLowerCase().includes(q));
  }, [choices, query]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    const timer = setTimeout(() => searchRef.current?.focus(), 0);
    return () => clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleChoose = (city) => {
    setOpen(false);
    setQuery('');
    onSelect?.(city);
  };

  return (
    <div
      ref={containerRef}
      className={`tixify-city-picker${className ? ` ${className}` : ''}`}
      aria-label={ariaLabel}
    >
      <button
        ref={triggerRef}
        type="button"
        className="tixify-city-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className="tixify-city-trigger-label">{selectedCity?.name || allLabel}</span>
        <span className="tixify-city-chevron" aria-hidden="true">
          ⌄
        </span>
      </button>

      <div className="tixify-city-menu" id={menuId} hidden={!open}>
        <input
          ref={searchRef}
          type="search"
          className="tixify-city-search"
          placeholder="Search a city…"
          aria-label="Search cities"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="tixify-city-options" role="listbox" aria-label="Available cities">
          {filteredChoices.map(({ city, name }) => {
            const isSelected = city
              ? Number(city.id) === Number(selectedCity?.id)
              : !selectedCity;
            return (
              <button
                key={city?.id ?? 'all'}
                type="button"
                className="tixify-city-option"
                role="option"
                aria-selected={isSelected}
                onClick={() => handleChoose(city)}
              >
                <span>{name}</span>
                <span className="tixify-city-check" />
              </button>
            );
          })}
        </div>
        {filteredChoices.length === 0 && (
          <p className="tixify-city-empty">No cities match your search.</p>
        )}
      </div>
    </div>
  );
}
