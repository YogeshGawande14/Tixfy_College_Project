import { apiGet, apiPost, apiPut } from './client';

export const BookingAPI = {
  create: (data) => apiPost('/bookings', data),
  getById: (id) => apiGet(`/bookings/${id}`),
  getReceipt: (id) => apiGet(`/bookings/${id}/receipt`),
  sendConfirmationEmail: (id) => apiPost(`/bookings/${id}/email-confirmation`, {}),
  getByUser: () => apiGet('/bookings/user/me'),
  cancel: (id) => apiPut(`/bookings/${id}/cancel`),
  getAvailableSeats: (showId) => apiGet(`/bookings/show/${showId}/available-seats`),
};

export const PaymentAPI = {
  createOrder: (data) => apiPost('/payment/create-order', data),
  verify: (data) => apiPost('/payment/verify', data),
  recordFailure: (data) => apiPost('/payment/failure', data),
};
