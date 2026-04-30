import api from './axios';

const PAYMENTS_BASE_URL = '/api/payments';
const GTQ_TO_USD_RATE = Number(import.meta.env.VITE_GTQ_TO_USD_RATE || 7.9458);

const gtqToUsd = (amount) => Number((Number(amount) / GTQ_TO_USD_RATE).toFixed(2));

export const paymentsApi = {
  /**
   * Crear una sesión de pago en Stripe
   * @param {Object} paymentData - Datos del pago
   * @param {Array} paymentData.items - Items a pagar
  * @param {string} paymentData.currency - Moneda (GTQ, USD, EUR, etc)
   * @param {string} paymentData.orderId - ID de la orden
   * @param {string} paymentData.customerId - Email o ID del cliente
   * @returns {Promise} Respuesta con URL de Stripe
   */
  createPaymentSession: (paymentData) =>
    api.post(`${PAYMENTS_BASE_URL}/create-session`, paymentData),

  /**
   * Obtener el estado de un pago
   * @param {string} orderId - ID de la orden
   * @returns {Promise} Estado del pago
   */
  getPaymentStatus: (orderId) =>
    api.get(`${PAYMENTS_BASE_URL}/status/${orderId}`),

  getPaymentBySession: (sessionId) =>
    api.get(`${PAYMENTS_BASE_URL}/session/${sessionId}`),

  /**
   * Crear sesión de pago desde carrito
   * @param {Object} cartData - Datos del carrito
   * @returns {Promise} Respuesta con URL de Stripe
   */
  createCheckoutFromCart: (cartData) => {
    const totalGtq = Number(
      cartData.resumen?.total
      ?? cartData.items?.reduce((sum, item) => {
        const itemTotal = Number(item.subtotal ?? (Number(item.precio_unitario) * Number(item.cantidad)));
        return sum + itemTotal;
      }, 0)
      ?? 0,
    );

    // Validar que el total sea positivo
    if (totalGtq <= 0) {
      throw new Error('El total del carrito debe ser mayor a 0');
    }

    const totalUsd = gtqToUsd(totalGtq);
    const orderName = cartData.pedido_id || `ORDER-${Date.now()}`;

    const items = [{
      name: `Pedido ${orderName}`,
      price: totalUsd,
      quantity: 1,
    }];

    const paymentData = {
      items,
      currency: 'USD',
      orderId: orderName,
    };

    // Añadir customerId solo si existe y es válido
    if (cartData.cliente_email && typeof cartData.cliente_email === 'string') {
      paymentData.customerId = cartData.cliente_email;
    }

    return api.post(`${PAYMENTS_BASE_URL}/create-session`, paymentData);
  },

  /**
   * Validar webhook de Stripe (se usa en backend, pero incluida para referencia)
   */
  webhook: (data) =>
    api.post(`${PAYMENTS_BASE_URL}/webhook`, data),
};

export default paymentsApi;
