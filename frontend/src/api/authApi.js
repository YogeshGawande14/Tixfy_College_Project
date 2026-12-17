import { apiGet, apiPost } from './client';

export const UserAPI = {
  register: (data) => apiPost('/users/register', data),
  isAdminSetupAvailable: () => apiGet('/users/admin/setup-available'),
  registerFirstAdmin: (data) => apiPost('/users/admin/register', data),
  login: (data) => apiPost('/users/login', data),
  portalLogin: (data) => apiPost('/auth/portal-login', data),
  logout: () => apiPost('/auth/logout', {}),
  requestPasswordReset: (data) => apiPost('/users/forgot-password', data),
  verifyPasswordResetCode: (data) => apiPost('/users/verify-reset-code', data),
  resetPassword: (data) => apiPost('/users/reset-password', data),
  sendRegistrationVerificationCode: (data) => apiPost('/users/registration/send-code', data),
  sendContactVerificationCode: (data) => apiPost('/users/me/verification/send-code', data),
  verifyContactCode: (data) => apiPost('/users/me/verification/verify-code', data),
  getAll: () => apiGet('/users'),
  getById: (id) => apiGet(`/users/${id}`),
};
