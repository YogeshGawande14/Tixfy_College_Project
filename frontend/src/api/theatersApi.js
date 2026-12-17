import { apiGet, apiPost } from './client';

export const TheaterAPI = {
  add: (data) => apiPost('/theaters', data),
  getAll: () => apiGet('/theaters'),
  getById: (id) => apiGet(`/theaters/${id}`),
  getByCity: (cityId) => apiGet(`/theaters/city/${cityId}`),
};

export const ScreenAPI = {
  add: (data) => apiPost('/screens', data),
  getAll: () => apiGet('/screens'),
  getById: (id) => apiGet(`/screens/${id}`),
  getByTheater: (theaterId) => apiGet(`/screens/theater/${theaterId}`),
};

export const SeatAPI = {
  add: (data) => apiPost('/seats', data),
  getByScreen: (screenId) => apiGet(`/seats/screen/${screenId}`),
  getById: (id) => apiGet(`/seats/${id}`),
};

export const ShowAPI = {
  add: (data) => apiPost('/shows', data),
  getAll: () => apiGet('/shows'),
  getById: (id) => apiGet(`/shows/${id}`),
  getByMovie: (movieId) => apiGet(`/shows/movie/${movieId}`),
  getByMovieAndDate: (movieId, date) => apiGet(`/shows/movie/${movieId}/date?date=${date}`),
  getUpcomingByCity: (cityId) => apiGet(`/shows/city/${encodeURIComponent(cityId)}`),
  getOccupancy: (showId) => apiGet(`/shows/${encodeURIComponent(showId)}/occupancy`),
};
