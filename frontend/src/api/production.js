import api from './axios';

const BASE = '/api/production';

const getAccessToken = () =>
  localStorage.getItem('accessToken') ||
  localStorage.getItem('token') ||
  sessionStorage.getItem('accessToken') ||
  '';

const authConfig = () => {
  const token = getAccessToken();
  return token
    ? {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    : {};
};

export const productionApi = {
  // Formulas
  obtenerFormulas: () => api.get(`${BASE}/formulas`, authConfig()),
  obtenerFormulasActivas: () => api.get(`${BASE}/formulas/active`, authConfig()),
  crearFormula: (data) => api.post(`${BASE}/formulas`, data, authConfig()),
  actualizarFormula: (id, data) => api.patch(`${BASE}/formulas/${id}`, data, authConfig()),
  eliminarFormula: (id) => api.delete(`${BASE}/formulas/${id}`, authConfig()),

  // Lotes
  obtenerLotesVisibles: () => api.get(`${BASE}/lotes`, authConfig()),
  obtenerTodosLotes: () => api.get(`${BASE}/lotes/all`, authConfig()),
  crearLote: (data) => api.post(`${BASE}/lotes`, data, authConfig()),
  actualizarLote: (id, data) => api.patch(`${BASE}/lotes/${id}`, data, authConfig()),
  finalizarLote: (id, data) =>
    api.patch(`${BASE}/lotes/${id}/finalizar`, data, authConfig()),
  eliminarLote: (id) => api.delete(`${BASE}/lotes/${id}`, authConfig()),

  // Ordenes
  obtenerOrdenes: () => api.get(`${BASE}/ordenes`, authConfig()),
  obtenerOrdenesDisponiblesParaLote: () =>
    api.get(`${BASE}/ordenes/disponibles-lote`, authConfig()),
  iniciarOrden: (id) => api.patch(`${BASE}/ordenes/iniciar`, { id }, authConfig()),
  finalizarOrden: (data) =>
    api.patch(`${BASE}/ordenes/finalizar`, data, authConfig()),

  // Logs
  obtenerLogs: () => api.get(`${BASE}/logs`, authConfig()),
  obtenerLogsPorModulo: (modulo) =>
    api.get(`${BASE}/logs/by-modulo?modulo=${encodeURIComponent(modulo)}`, authConfig()),
};
