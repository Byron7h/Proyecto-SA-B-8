import axios from 'axios';

const AUTH_STORAGE_KEY = import.meta.env.VITE_AUTH_STORAGE_KEY || 'pharm_usac_sa_access_token';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '',
  timeout: Number(import.meta.env.VITE_API_TIMEOUT || 15000),
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(AUTH_STORAGE_KEY);

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export default api;
