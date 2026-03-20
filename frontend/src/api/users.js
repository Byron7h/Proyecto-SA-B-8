import api from './axios';

const BASE = '/api/users';

export const usersApi = {
  createClient: (payload) => api.post(`${BASE}/clients`, payload),
  createEmployee: (payload) => api.post(`${BASE}/employees`, payload),
  getProfile: () => api.get(`${BASE}/profile`),
  updateProfile: (payload) => api.patch(`${BASE}/profile`, payload),
  listUsers: (params = {}) => api.get(BASE, { params }),
  listRoles: () => api.get(`${BASE}/roles`),
  listOptions: (params = {}) => api.get(`${BASE}/options`, { params }),
  deactivateUser: (userId, payload) => api.patch(`${BASE}/${userId}/deactivate`, payload),
  reactivateUser: (userId) => api.patch(`${BASE}/${userId}/reactivate`),
  listLogs: (params = {}) => api.get(`${BASE}/logs`, { params }),
};
