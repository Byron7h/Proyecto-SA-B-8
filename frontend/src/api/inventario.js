import api from './axios';

const BASE = '/api/inventario';
const CATALOGO_BASE = '/api/catalogo';

export const inventarioApi = {
  // ── Stock por lote (lotes con estado "Disponible") ──
  obtenerLotes: (filtros = {}) => {
    const params = new URLSearchParams();
    if (filtros.q) params.append('q', filtros.q);
    const query = params.toString();
    return api.get(`${BASE}/lotes${query ? `?${query}` : ''}`);
  },

  trasladarLote: (id, precio) => api.patch(`${BASE}/lotes/${id}/trasladar`, { precio_base: precio }),

  // ── Inventario general (lotes con estado "Inventariado") ──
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

  obtenerCatalogo: (filtros = {}) => {
    const params = new URLSearchParams();
    if (filtros.tipo) params.append('tipo', filtros.tipo);
    if (filtros.q) params.append('q', filtros.q);
    const query = params.toString();
    return api.get(`${CATALOGO_BASE}${query ? `?${query}` : ''}`);
  },

  obtenerTiposProducto: () => api.get(`${CATALOGO_BASE}/tipos`),

  obtenerCarrito: () => api.get(`${BASE}/ecommerce/carrito`),

  agregarCarritoItem: (data) => api.post(`${BASE}/ecommerce/carrito/items`, data),

  actualizarCarritoItem: (itemId, data) => api.patch(`${BASE}/ecommerce/carrito/items/${itemId}`, data),

  eliminarCarritoItem: (itemId) => api.delete(`${BASE}/ecommerce/carrito/items/${itemId}`),

  olvidarCarrito: () => api.delete(`${BASE}/ecommerce/carrito`),

  checkoutCarrito: (data) => api.post(`${BASE}/ecommerce/checkout`, data),
};
