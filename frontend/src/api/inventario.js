import api from './axios';

const BASE = '/api/inventario';

export const inventarioApi = {
  obtenerStock: () => api.get(`${BASE}/stock`),

  obtenerBajoStock: () => api.get(`${BASE}/stock/bajo`),

  notificarStock: (id, email) => api.post(`${BASE}/${id}/notificar`, { email }),

  crearPedido: (data) => api.post(`${BASE}/pedidos`, data),

  obtenerPedidos: () => api.get(`${BASE}/pedidos`),

  obtenerPedido: (id) => api.get(`${BASE}/pedidos/${id}`),

  enviarPedido: (id) => api.patch(`${BASE}/pedidos/${id}/enviar`),

  finalizarPedido: (id) => api.patch(`${BASE}/pedidos/${id}/finalizar`),

  obtenerLogs: (filtros = {}) => {
    const params = new URLSearchParams();
    if (filtros.usuarioId) params.append('usuarioId', filtros.usuarioId);
    if (filtros.fechaInicio) params.append('fechaInicio', filtros.fechaInicio);
    if (filtros.fechaFin) params.append('fechaFin', filtros.fechaFin);
    if (filtros.accion) params.append('accion', filtros.accion);
    const query = params.toString();
    return api.get(`${BASE}/logs${query ? `?${query}` : ''}`);
  },
};
