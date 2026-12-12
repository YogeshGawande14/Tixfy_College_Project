// ===== API BASE URL =====
const API = 'http://localhost:8081/api';

async function apiFetch(url, options) {
    try {
        return await fetch(url, options);
    } catch (error) {
        throw new Error(`Cannot reach the Tixify API at ${API}. Make sure the Spring Boot app is running in IntelliJ and try again.`);
    }
}

// ===== GENERIC FETCH HELPERS =====
async function apiGet(endpoint) {
    const res = await apiFetch(`${API}${endpoint}`);
    if (!res.ok) {
        const err = await res.json().catch(() => ({ message: res.statusText }));
        throw new Error(err.message || err.detail || err.title || 'Request failed');
    }
    return res.json();
}

async function apiPost(endpoint, data) {
    const res = await apiFetch(`${API}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({ message: res.statusText }));
        throw new Error(err.message || err.detail || err.title || 'Request failed');
    }
    return res.json();
}

async function apiPut(endpoint, data) {
    const res = await apiFetch(`${API}${endpoint}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: data ? JSON.stringify(data) : undefined
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({ message: res.statusText }));
        throw new Error(err.message || err.detail || err.title || 'Request failed');
    }
    return res.json();
}

async function apiDelete(endpoint) {
    const res = await apiFetch(`${API}${endpoint}`, { method: 'DELETE' });
    if (!res.ok) {
        const err = await res.json().catch(() => ({ message: res.statusText }));
        throw new Error(err.message || err.detail || err.title || 'Request failed');
    }
    // might return text
    const text = await res.text();
    try { return JSON.parse(text); } catch { return text; }
}

// ===== USER APIs =====
const UserAPI = {
    register: (data) => apiPost('/users/register', data),
    isAdminSetupAvailable: () => apiGet('/users/admin/setup-available'),
    registerFirstAdmin: (data) => apiPost('/users/admin/register', data),
    login: (data) => apiPost('/users/login', data),
    requestPasswordReset: (data) => apiPost('/users/forgot-password', data),
    verifyPasswordResetCode: (data) => apiPost('/users/verify-reset-code', data),
    resetPassword: (data) => apiPost('/users/reset-password', data),
    getAll: () => apiGet('/users'),
    getById: (id) => apiGet(`/users/${id}`)
};

// ===== CITY APIs =====
const CityAPI = {
    add: (data) => apiPost('/cities', data),
    getAll: () => apiGet('/cities'),
    getById: (id) => apiGet(`/cities/${id}`)
};

// ===== MOVIE APIs =====
const MovieAPI = {
    add: (data) => apiPost('/movies', data),
    getAll: () => apiGet('/movies'),
    getById: (id) => apiGet(`/movies/${id}`),
    search: (title) => apiGet(`/movies/search?title=${encodeURIComponent(title)}`),
    getByGenre: (genre) => apiGet(`/movies/genre/${genre}`),
    getByLanguage: (lang) => apiGet(`/movies/language/${lang}`),
    update: (id, data) => apiPut(`/movies/${id}`, data),
    delete: (id) => apiDelete(`/movies/${id}`)
};

// ===== THEATER APIs =====
const TheaterAPI = {
    add: (data) => apiPost('/theaters', data),
    getAll: () => apiGet('/theaters'),
    getById: (id) => apiGet(`/theaters/${id}`),
    getByCity: (cityId) => apiGet(`/theaters/city/${cityId}`)
};

// ===== SCREEN APIs =====
const ScreenAPI = {
    add: (data) => apiPost('/screens', data),
    getAll: () => apiGet('/screens'),
    getById: (id) => apiGet(`/screens/${id}`),
    getByTheater: (theaterId) => apiGet(`/screens/theater/${theaterId}`)
};

// ===== SEAT APIs =====
const SeatAPI = {
    add: (data) => apiPost('/seats', data),
    getByScreen: (screenId) => apiGet(`/seats/screen/${screenId}`),
    getById: (id) => apiGet(`/seats/${id}`)
};

// ===== SHOW APIs =====
const ShowAPI = {
    add: (data) => apiPost('/shows', data),
    getAll: () => apiGet('/shows'),
    getById: (id) => apiGet(`/shows/${id}`),
    getByMovie: (movieId) => apiGet(`/shows/movie/${movieId}`),
    getByMovieAndDate: (movieId, date) => apiGet(`/shows/movie/${movieId}/date?date=${date}`),
    getUpcomingByCity: (cityId) => apiGet(`/shows/city/${encodeURIComponent(cityId)}`),
    getOccupancy: (showId) => apiGet(`/shows/${encodeURIComponent(showId)}/occupancy`)
};

// ===== BOOKING APIs =====
const BookingAPI = {
    create: (data) => apiPost('/bookings', data),
    getById: (id) => apiGet(`/bookings/${id}`),
    getReceipt: (id, userId) => apiGet(`/bookings/${id}/receipt?userId=${encodeURIComponent(userId)}`),
    sendConfirmationEmail: (id, userId, customMessage = '') => apiPost(`/bookings/${id}/email-confirmation?userId=${encodeURIComponent(userId)}`, { customMessage }),
    getByUser: (userId) => apiGet(`/bookings/user/${userId}`),
    cancel: (id) => apiPut(`/bookings/${id}/cancel`),
    getAvailableSeats: (showId) => apiGet(`/bookings/show/${showId}/available-seats`)
};

// ===== RAZORPAY PAYMENT APIs =====
const PaymentAPI = {
    createOrder: (data) => apiPost('/payment/create-order', data),
    verify: (data) => apiPost('/payment/verify', data),
    recordFailure: (data) => apiPost('/payment/failure', data)
};
