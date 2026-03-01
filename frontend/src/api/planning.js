import api from './axios';

const BASE = '/api/planning';

export const planningApi = {
  obtenerCreadas: () => api.get(`${BASE}/creadas`),

  obtenerActivas: () => api.get(`${BASE}/activas`),

  obtenerPorId: (id) => api.get(`${BASE}/${id}`),

  obtenerCaducadas: () => api.get(`${BASE}/caducadas`),

  obtenerEnProduccion: () => api.get(`${BASE}/en-produccion`),

  crear: (data) => api.post(BASE, data),

  eliminar: (id) => api.patch(`${BASE}/${id}/eliminar`),

  enviarProduccion: (id) => api.patch(`${BASE}/${id}/enviar-produccion`),

  iniciarModificacion: (id) => api.patch(`${BASE}/${id}/modificar`),

  guardarModificacion: (id, data) => api.patch(`${BASE}/${id}/guardar`, data),

  generarNueva: (id, usuarioId) =>
    api.post(`${BASE}/${id}/generar-nueva`, { usuarioId }),

  obtenerLogs: (filtros = {}) => {
    const params = new URLSearchParams();
    if (filtros.usuario) params.append('usuario', filtros.usuario);
    if (filtros.fechaInicio) params.append('fechaInicio', filtros.fechaInicio);
    if (filtros.fechaFin) params.append('fechaFin', filtros.fechaFin);
    if (filtros.accion) params.append('accion', filtros.accion);
    const query = params.toString();
    return api.get(`${BASE}/logs${query ? `?${query}` : ''}`);
  },
};
