import { apiDelete, apiGet, apiPost, apiPut } from './client';

export const CityAPI = {
  add: (data) => apiPost('/cities', data),
  getAll: () => apiGet('/cities'),
  getById: (id) => apiGet(`/cities/${id}`),
};

export const MovieAPI = {
  add: (data) => apiPost('/movies', data),
  getAll: () => apiGet('/movies'),
  getById: (id) => apiGet(`/movies/${id}`),
  search: (title) => apiGet(`/movies/search?title=${encodeURIComponent(title)}`),
  getByGenre: (genre) => apiGet(`/movies/genre/${genre}`),
  getByLanguage: (lang) => apiGet(`/movies/language/${lang}`),
  update: (id, data) => apiPut(`/movies/${id}`, data),
  delete: (id) => apiDelete(`/movies/${id}`),
};
