const TixifyRecommendations = (() => {
    const storageKey = 'tixify_movie_interests_v1';

    function currentKey() {
        let user = null;
        try { user = typeof getLoggedInUser === 'function' ? getLoggedInUser() : null; } catch { /* Use guest preferences if the stored session is invalid. */ }
        return user?.id ? `${storageKey}_user_${user.id}` : `${storageKey}_guest`;
    }

    function emptyPreferences() {
        return {
            genres: [], languages: [], genreWeights: {}, languageWeights: {},
            viewedMovieIds: [], bookedMovieIds: [], bookingIds: []
        };
    }

    function read() {
        try {
            const value = JSON.parse(localStorage.getItem(currentKey()) || 'null');
            return value && typeof value === 'object' ? { ...emptyPreferences(), ...value } : emptyPreferences();
        } catch {
            return emptyPreferences();
        }
    }

    function save(preferences) {
        try { localStorage.setItem(currentKey(), JSON.stringify(preferences)); }
        catch { /* Recommendations remain available for the current page even if storage is full. */ }
    }

    function categories(value) {
        return String(value || '').split(/[,/|]/).map(item => item.trim()).filter(Boolean);
    }

    function addWeights(target, values, amount) {
        values.forEach(value => {
            const key = value.toLocaleLowerCase();
            target[key] = (target[key] || 0) + amount;
        });
    }

    function toggle(type, value) {
        const preferences = read();
        const key = type === 'genres' ? 'genres' : 'languages';
        const normalized = String(value).trim().toLocaleLowerCase();
        const existing = new Set(preferences[key].map(item => String(item).toLocaleLowerCase()));
        preferences[key] = existing.has(normalized)
            ? preferences[key].filter(item => String(item).toLocaleLowerCase() !== normalized)
            : [...preferences[key], value];
        save(preferences);
        return preferences;
    }

    function clear() {
        const preferences = read();
        preferences.genres = [];
        preferences.languages = [];
        save(preferences);
        return preferences;
    }

    function trackViewed(movie) {
        if (!movie?.id) return;
        const preferences = read();
        const id = String(movie.id);
        if (preferences.viewedMovieIds.includes(id)) return;
        preferences.viewedMovieIds = [id, ...preferences.viewedMovieIds].slice(0, 50);
        addWeights(preferences.genreWeights, categories(movie.genre), 1);
        addWeights(preferences.languageWeights, categories(movie.language), 1);
        save(preferences);
    }

    function trackBooking(booking) {
        const movie = booking?.show?.movie;
        if (!movie?.id) return;
        const preferences = read();
        const bookingId = booking.id == null ? null : String(booking.id);
        if (bookingId && preferences.bookingIds.includes(bookingId)) return;
        if (bookingId) preferences.bookingIds = [...preferences.bookingIds, bookingId].slice(-100);
        const movieId = String(movie.id);
        if (!preferences.bookedMovieIds.includes(movieId)) preferences.bookedMovieIds.push(movieId);
        addWeights(preferences.genreWeights, categories(movie.genre), 3);
        addWeights(preferences.languageWeights, categories(movie.language), 2);
        save(preferences);
    }

    function syncBookings(bookings) {
        (Array.isArray(bookings) ? bookings : [])
            .filter(booking => String(booking?.status || '').toUpperCase() === 'CONFIRMED')
            .forEach(trackBooking);
    }

    function rank(movies, excludedMovieId, limit = 8) {
        const preferences = read();
        const selectedGenres = new Set(preferences.genres.map(value => String(value).toLocaleLowerCase()));
        const selectedLanguages = new Set(preferences.languages.map(value => String(value).toLocaleLowerCase()));
        const excluded = excludedMovieId == null ? '' : String(excludedMovieId);
        return (Array.isArray(movies) ? movies : [])
            .filter(movie => movie?.id != null && String(movie.id) !== excluded)
            .map(movie => {
                let score = Number(movie.rating) || 0;
                categories(movie.genre).forEach(genre => {
                    const key = genre.toLocaleLowerCase();
                    if (selectedGenres.has(key)) score += 12;
                    score += Math.min(preferences.genreWeights[key] || 0, 10) * 2;
                });
                categories(movie.language).forEach(language => {
                    const key = language.toLocaleLowerCase();
                    if (selectedLanguages.has(key)) score += 8;
                    score += Math.min(preferences.languageWeights[key] || 0, 10) * 2;
                });
                return { movie, score };
            })
            .sort((left, right) => right.score - left.score || String(left.movie.title).localeCompare(String(right.movie.title)))
            .slice(0, limit)
            .map(item => item.movie);
    }

    function hasTaste() {
        const preferences = read();
        return preferences.genres.length > 0 || preferences.languages.length > 0
            || Object.keys(preferences.genreWeights).length > 0 || Object.keys(preferences.languageWeights).length > 0;
    }

    function getSelected(type) {
        return read()[type === 'genres' ? 'genres' : 'languages'];
    }

    return { clear, getSelected, hasTaste, rank, syncBookings, toggle, trackBooking, trackViewed };
})();