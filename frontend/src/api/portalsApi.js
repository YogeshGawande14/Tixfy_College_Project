import { apiDelete, apiGet, apiPost, apiPut } from './client';

export const PortalAPI = {
  logout: () => apiPost('/auth/logout', {}),
  registerTheatre: (data) => apiPost('/theaters/register', data),
  theatres: (status = 'ALL') =>
    apiGet(`/super-admin/theatres?status=${encodeURIComponent(status)}`),
  setTheatreStatus: (id, status, reason = '') =>
    apiPut(`/super-admin/theatres/${encodeURIComponent(id)}/status`, {
      status,
      rejectionReason: status === 'REJECTED' ? reason : '',
      suspensionReason: status === 'SUSPENDED' ? reason : '',
    }),
  movies: () => apiGet('/super-admin/movies'),
  setMovieStatus: (id, status, reason = '') =>
    apiPut(`/super-admin/movies/${encodeURIComponent(id)}/status`, { status, reason }),
  cities: () => apiGet('/super-admin/cities'),
  setCityStatus: (id, status, reason = '') =>
    apiPut(`/super-admin/cities/${encodeURIComponent(id)}/status`, { status, reason }),
  dashboard: () => apiGet('/theatre-admin/dashboard'),
  screens: () => apiGet('/theatre-admin/screens'),
  addScreen: (data) => apiPost('/theatre-admin/screens', data),
  updateScreen: (id, data) => apiPut(`/theatre-admin/screens/${encodeURIComponent(id)}`, data),
  shows: () => apiGet('/theatre-admin/shows'),
  addShow: (data) => apiPost('/theatre-admin/shows', data),
  updateShow: (id, data) => apiPut(`/theatre-admin/shows/${encodeURIComponent(id)}`, data),
  deleteShow: (id) => apiDelete(`/theatre-admin/shows/${encodeURIComponent(id)}`),
  bookings: () => apiGet('/theatre-admin/bookings'),
};
