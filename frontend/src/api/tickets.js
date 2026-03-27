import api from './axios';

const BASE = '/api/tickets';

export const ticketsApi = {
  listCatalogs: () => api.get(`${BASE}/catalogs`),
  create: (payload) => api.post(BASE, payload),
  listMine: (params = {}) => api.get(`${BASE}/me`, { params }),
  listAdmin: (params = {}) => api.get(`${BASE}/admin`, { params }),
  getOne: (ticketId) => api.get(`${BASE}/${ticketId}`),
  assign: (ticketId, payload) => api.patch(`${BASE}/${ticketId}/assign`, payload),
  changeStatus: (ticketId, payload) => api.patch(`${BASE}/${ticketId}/status`, payload),
  close: (ticketId, payload) => api.patch(`${BASE}/${ticketId}/close`, payload),
  addComment: (ticketId, payload) => api.post(`${BASE}/${ticketId}/comments`, payload),
  listComments: (ticketId) => api.get(`${BASE}/${ticketId}/comments`),
  listHistory: (ticketId) => api.get(`${BASE}/${ticketId}/history`),
};
