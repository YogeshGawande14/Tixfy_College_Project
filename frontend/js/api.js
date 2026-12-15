// ===== API BASE URL =====
const API_HOST = window.location.hostname || 'localhost';
const API = window.TIXIFY_API_BASE || (window.location.port === '8081'
    ? `${window.location.origin}/api`
    : `${window.location.protocol === 'https:' ? 'https:' : 'http:'}//${API_HOST}:8081/api`);

async function apiFetch(url, options) {
    try {
        const request = options || {};
        const headers = new Headers(request.headers || {});
        const token = sessionStorage.getItem('tixify_portal_token') || sessionStorage.getItem('tixify_customer_token');
        if (token) headers.set('Authorization', `Bearer ${token}`);
        return await fetch(url, { ...request, headers });
    } catch (error) {
        throw new Error('Tixify is temporarily unavailable. Please try again shortly.');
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
    if (res.status === 204) return null;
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
    portalLogin: (data) => apiPost('/auth/portal-login', data),
    requestPasswordReset: (data) => apiPost('/users/forgot-password', data),
    verifyPasswordResetCode: (data) => apiPost('/users/verify-reset-code', data),
    resetPassword: (data) => apiPost('/users/reset-password', data),
    sendRegistrationVerificationCode: (data) => apiPost('/users/registration/send-code', data),
    sendContactVerificationCode: (data) => apiPost('/users/me/verification/send-code', data),
    verifyContactCode: (data) => apiPost('/users/me/verification/verify-code', data),
    getAll: () => apiGet('/users'),
    getById: (id) => apiGet(`/users/${id}`)
};

const PortalAPI = {
    logout: () => apiPost('/auth/logout', {}),
    registerTheatre: (data) => apiPost('/theaters/register', data),
    theatres: (status = 'ALL') => apiGet(`/super-admin/theatres?status=${encodeURIComponent(status)}`),
    setTheatreStatus: (id, status, reason = '') => apiPut(`/super-admin/theatres/${encodeURIComponent(id)}/status`, { status, rejectionReason: status === 'REJECTED' ? reason : '', suspensionReason: status === 'SUSPENDED' ? reason : '' }),
    movies: () => apiGet('/super-admin/movies'),
    setMovieStatus: (id, status, reason = '') => apiPut(`/super-admin/movies/${encodeURIComponent(id)}/status`, { status, reason }),
    cities: () => apiGet('/super-admin/cities'),
    setCityStatus: (id, status, reason = '') => apiPut(`/super-admin/cities/${encodeURIComponent(id)}/status`, { status, reason }),
    dashboard: () => apiGet('/theatre-admin/dashboard'),
    screens: () => apiGet('/theatre-admin/screens'),
    addScreen: (data) => apiPost('/theatre-admin/screens', data),
    updateScreen: (id, data) => apiPut(`/theatre-admin/screens/${encodeURIComponent(id)}`, data),
    shows: () => apiGet('/theatre-admin/shows'),
    addShow: (data) => apiPost('/theatre-admin/shows', data),
    updateShow: (id, data) => apiPut(`/theatre-admin/shows/${encodeURIComponent(id)}`, data),
    deleteShow: (id) => apiDelete(`/theatre-admin/shows/${encodeURIComponent(id)}`),
    bookings: () => apiGet('/theatre-admin/bookings')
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
    getReceipt: (id) => apiGet(`/bookings/${id}/receipt`),
    sendConfirmationEmail: (id) => apiPost(`/bookings/${id}/email-confirmation`, {}),
    getByUser: () => apiGet('/bookings/user/me'),
    cancel: (id) => apiPut(`/bookings/${id}/cancel`),
    getAvailableSeats: (showId) => apiGet(`/bookings/show/${showId}/available-seats`)
};

// ===== RAZORPAY PAYMENT APIs =====
const PaymentAPI = {
    createOrder: (data) => apiPost('/payment/create-order', data),
    verify: (data) => apiPost('/payment/verify', data),
    recordFailure: (data) => apiPost('/payment/failure', data)
};

// ===== WATCH PARTY APIs =====
const WatchPartyAPI = {
    create: (data) => apiPost('/groups/create', data),
    getByCode: (code) => apiGet(`/groups/${encodeURIComponent(code)}`),
    join: (code, data) => apiPost(`/groups/join/${encodeURIComponent(code)}`, data),
    searchUsers: (query) => apiGet(`/users/search?query=${encodeURIComponent(query)}`),
    invite: (groupId, data) => apiPost(`/groups/${groupId}/invite`, data),
    pendingInvites: () => apiGet('/invites/pending'),
    pending: () => apiGet('/invites/pending'),
    respondInvite: (inviteId, data) => apiPost(`/invites/${inviteId}/respond`, data),
    getState: (code) => apiGet(`/groups/${encodeURIComponent(code)}/state`),
    getMessages: (code, afterId) => apiGet(`/groups/${encodeURIComponent(code)}/messages${afterId ? `?afterId=${encodeURIComponent(afterId)}` : ''}`),
    sendMessage: (code, data) => apiPost(`/groups/${encodeURIComponent(code)}/messages`, data),
    updateRsvp: (code, data) => apiPost(`/groups/${encodeURIComponent(code)}/rsvp`, data),
    getPolls: (code) => apiGet(`/groups/${encodeURIComponent(code)}/polls`),
    createPoll: (code, data) => apiPost(`/groups/${encodeURIComponent(code)}/polls`, data),
    votePoll: (code, pollId, data) => apiPost(`/groups/${encodeURIComponent(code)}/polls/${pollId}/vote`, data),
    closePoll: (code, pollId) => apiPost(`/groups/${encodeURIComponent(code)}/polls/${pollId}/close`, {})
};
