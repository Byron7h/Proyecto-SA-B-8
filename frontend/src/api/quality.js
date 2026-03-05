import api from './axios';

const BASE = '/api/quality';

export const qualityApi = {
  listBatches: (params = {}) => api.get(`${BASE}/batches`, { params }),

  assignBatch: (batchReferenceId, payload) =>
    api.patch(`${BASE}/batches/${batchReferenceId}/assign`, payload),

  analyzeBatch: (batchReferenceId, payload) =>
    api.patch(`${BASE}/batches/${batchReferenceId}/analyze`, payload),

  releaseBatch: (batchReferenceId, payload) =>
    api.patch(`${BASE}/batches/${batchReferenceId}/release`, payload),

  listLogs: (params = {}) => api.get(`${BASE}/logs`, { params }),
};