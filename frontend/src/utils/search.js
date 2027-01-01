export function normalizeSearch(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .trim()
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase();
}

export function findCityByName(cities, query) {
  const name = normalizeSearch(query);
  return name ? cities.find((city) => normalizeSearch(city.name) === name) || null : null;
}

export function matchesMovieSearch(movie, query) {
  const terms = normalizeSearch(query).split(' ').filter(Boolean);
  const text = normalizeSearch([movie.title, movie.genre, movie.language, movie.description].join(' '));
  return terms.every((term) => text.includes(term));
}
