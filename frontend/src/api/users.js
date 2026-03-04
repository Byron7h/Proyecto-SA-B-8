import api from './axios';

const BASE = '/users';

export const usersApi = {
  createClient: (payload) => api.post(`${BASE}/clients`, payload),
};
