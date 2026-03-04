import api from './axios';

const BASE = '/users';

export const usersApi = {
  createClient: (payload) => api.post(`${BASE}/clients`, payload),
  getProfile: () => api.get(`${BASE}/profile`),
  updateProfile: (payload) => api.patch(`${BASE}/profile`, payload),
};
