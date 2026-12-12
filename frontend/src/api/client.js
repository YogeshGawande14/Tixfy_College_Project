const baseUrl = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8081/api').replace(/\/$/, '');

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers },
    });
  } catch {
    throw new Error(`Cannot reach ${baseUrl}. Check that the backend is running and the API URL points to the backend PC.`);
  }
  if (!response.ok) {
    const problem = await response.json().catch(() => ({}));
    throw new Error(problem.message || problem.detail || problem.title || `Request failed (${response.status})`);
  }
  if (response.status === 204) return null;
  const text = await response.text();
  if (!text) return null;
  try { return JSON.parse(text); } catch { return text; }
}

const json = (method, body) => ({ method, body: JSON.stringify(body) });
export const api = {
  movies: () => request('/movies'),
  movie: (id) => request(`/movies/${id}`),
  searchMovies: (title) => request(`/movies/search?title=${encodeURIComponent(title)}`),
  showsForMovie: (id) => request(`/shows/movie/${id}`),
  showsForMovieOnDate: (id, date) => request(`/shows/movie/${id}/date?date=${encodeURIComponent(date)}`),
  cities: () => request('/cities'),
  theaters: () => request('/theaters'),
  theatersForCity: (id) => request(`/theaters/city/${id}`),
  seatsForScreen: (id) => request(`/seats/screen/${id}`),
  availableSeats: (showId) => request(`/bookings/show/${showId}/available-seats`),
  register: (data) => request('/users/register', json('POST', data)),
  login: (data) => request('/users/login', json('POST', data)),
  createBooking: (data) => request('/bookings', json('POST', data)),
  bookingReceipt: (id, userId) => request(`/bookings/${id}/receipt?userId=${encodeURIComponent(userId)}`),
  getMyBookings: (userId) => request(`/bookings/user/${encodeURIComponent(userId)}`),

  // Admin / Super Admin
  adminLogin: (data) => request('/admin/login', json('POST', data)),
  addSuperAdmin: (data) => request('/admin/super-admins', json('POST', data)),
  getOwners: () => request('/admin/owners'),
  approveOwner: (id) => request(`/admin/owners/${id}/approve`, { method: 'PUT' }),
  rejectOwner: (id) => request(`/admin/owners/${id}/reject`, { method: 'PUT' }),
  getUsers: () => request('/admin/users'),
  deleteUser: (id) => request(`/admin/users/${id}`, { method: 'DELETE' }),
  addMovie: (data) => request('/admin/movies', json('POST', data)),
  updateMovie: (id, data) => request(`/admin/movies/${id}`, json('PUT', data)),
  deleteMovie: (id) => request(`/admin/movies/${id}`, { method: 'DELETE' }),
  addTheater: (data) => request('/admin/theaters', json('POST', data)),
  updateTheater: (id, data) => request(`/admin/theaters/${id}`, json('PUT', data)),
  deleteTheater: (id) => request(`/admin/theaters/${id}`, { method: 'DELETE' }),

  // Theatre Owner
  ownerRegister: (data) => request('/owner/register', json('POST', data)),
  ownerLogin: (data) => request('/owner/login', json('POST', data)),
  updateOwnerTheater: (id, data) => request(`/owner/theater/${id}`, json('PUT', data)),
  addScreen: (data) => request('/owner/screens', json('POST', data)),
  getOwnerShows: () => request('/owner/shows'),
  addShow: (data) => request('/owner/shows', json('POST', data)),
  getOwnerBookings: () => request('/owner/bookings'),

  // Temporary Seat Locking (5 minutes)
  lockSeats: (data) => request('/seat-locks/lock', json('POST', data)),
  releaseSeats: (data) => request('/seat-locks/release', json('POST', data)),
  activeSeatLocks: (showId) => request(`/seat-locks/show/${showId}`),

  // CrowdSense & Alternative Show Finder
  crowdSense: (showId) => request(`/shows/${showId}/crowdsense`),
  alternativeShows: (showId) => request(`/shows/${showId}/alternatives`),

  // Friends Discussion & Group Booking
  discussions: () => request('/discussions'),
  discussion: (id) => request(`/discussions/${id}`),
  createDiscussion: (data) => request('/discussions', json('POST', data)),
  postMessage: (id, data) => request(`/discussions/${id}/messages`, json('POST', data)),
  voteMovie: (id, data) => request(`/discussions/${id}/vote`, json('POST', data)),
};

export const API_BASE_URL = baseUrl;
