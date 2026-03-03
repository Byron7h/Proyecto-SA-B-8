import api from './axios';

const BASE = '/auth';

export const authApi = {
  login: (payload) => api.post(`${BASE}/login`, payload),
  verify: () => api.get(`${BASE}/verify`),
};
