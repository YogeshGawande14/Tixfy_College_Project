function normalizeTixifySearch(value) {
    return String(value ?? '').normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleLowerCase();
}

function matchesTixifyMovie(movie, query) {
    const terms = normalizeTixifySearch(query).split(' ').filter(Boolean);
    const text = normalizeTixifySearch([movie.title, movie.genre, movie.language, movie.description].join(' '));
    return terms.every(term => text.includes(term));
}

function findTixifyCity(cities, query) {
    const name = normalizeTixifySearch(query);
    return name ? cities.find(city => normalizeTixifySearch(city.name) === name) || null : null;
}
