import api from './axios';

const BASE = '/api/auth';

export const authApi = {
  login: (payload) => api.post(`${BASE}/login`, payload),
  verify: () => api.get(`${BASE}/verify`),
  verifyEmail: (payload) => api.post(`${BASE}/verify-email`, payload),
  forgotPassword: (payload) => api.post(`${BASE}/forgot-password`, payload),
  setInitialPassword: (payload) => api.post(`${BASE}/set-initial-password`, payload),
  resetPassword: (payload) => api.post(`${BASE}/reset-password`, payload),
  resendVerification: (payload) => api.post(`${BASE}/resend-verification`, payload),
  resendPasswordSetup: (payload) => api.post(`${BASE}/resend-password-setup`, payload),
};
