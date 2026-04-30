import { useContext, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import paymentsApi from '../../api/payments.js';
import { inventarioApi } from '../../api/inventario';
import { CartContext } from '../../context/CartContext';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import Loading from '../../components/ui/Loading';
import '../../styles/payment.css';

export default function PaymentSuccess() {
  const navigate = useNavigate();
  const { refreshCart } = useContext(CartContext);
  const [searchParams] = useSearchParams();
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [paymentData, setPaymentData] = useState(null);
  const [orderSummary, setOrderSummary] = useState(null);
  
  const sessionId = searchParams.get('session_id');
  const returnPath = '/ecommerce/catalogo';
  const homePath = '/';

  useEffect(() => {
    const fetchPaymentStatus = async () => {
      try {
        const storedCartData = sessionStorage.getItem('paymentCartData');

        if (storedCartData) {
          try {
            setOrderSummary(JSON.parse(storedCartData));
          } catch (parseError) {
            console.error('Error parsing stored payment cart data:', parseError);
          }
        }

        if (!sessionId) {
          setError('No se encontró el identificador de la sesión de Stripe, pero el pago puede haberse completado correctamente.');
          setLoading(false);
          return;
        }

        // Consulta al backend integrado por session_id a través del gateway
        try {
          const resp = await paymentsApi.getPaymentBySession(sessionId);
          if (resp.data) {
            const data = resp.data;

            if (data.status === 'COMPLETED' && storedCartData) {
              const checkoutFlagKey = `checkout_completed_${sessionId}`;
              const checkoutAlreadyDone = sessionStorage.getItem(checkoutFlagKey) === '1';

              if (!checkoutAlreadyDone) {
                try {
                  const cart = JSON.parse(storedCartData);
                  await inventarioApi.checkoutCarrito({
                    nombre_cliente: cart.nombre_cliente,
                    nit_cliente: cart.nit_cliente,
                    direccion_entrega: cart.direccion_entrega,
                    comentario: `Checkout confirmado por Stripe. Session: ${sessionId}`,
                  });
                  await refreshCart();
                  sessionStorage.setItem(checkoutFlagKey, '1');
                } catch (checkoutErr) {
                  console.error('Error finalizing ecommerce checkout:', checkoutErr);
                }
              }
            }

            setPaymentData({
              status: data.status ?? 'PENDING',
              sessionId: sessionId,
              timestamp: new Date().toLocaleString(),
              orderId: data.orderId ?? orderSummary?.pedido_id,
            });
          } else {
            // fallback: marcar como pendiente
            setPaymentData({
              status: 'PENDING',
              sessionId: sessionId,
              timestamp: new Date().toLocaleString(),
            });
          }
        } catch (err) {
          console.error('Error contacting payment service:', err);
          setPaymentData({
            status: 'PENDING',
            sessionId: sessionId,
            timestamp: new Date().toLocaleString(),
          });
        }
      } catch (err) {
        console.error('Error fetching payment status:', err);
        setError('No se pudo verificar el estado del pago');
      } finally {
        setLoading(false);
      }
    };

    fetchPaymentStatus();
    
    return () => {
      sessionStorage.removeItem('paymentCartData');
    };
  }, [sessionId]);

  if (loading) {
    return <Loading message="Verificando tu pago..." />;
  }

  const isPaymentCompleted = paymentData?.status === 'COMPLETED';
  const canTrackPayment = Boolean(paymentData?.sessionId || sessionId);

  const items = orderSummary?.items ?? [];
  const summaryTotal = Number(orderSummary?.resumen?.total || 0);
  const summarySubtotal = Number(orderSummary?.resumen?.subtotal || 0);
  const summaryDiscount = Number(orderSummary?.resumen?.descuento_total || 0);

  return (
    <div className="payment-page">
      <div className="payment-result success">
        <div className="result-icon">
          <svg 
            className="success-icon" 
            viewBox="0 0 24 24" 
            fill="none" 
            stroke="currentColor" 
            strokeWidth="2"
          >
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
        </div>

        <div className="result-content">
          <p className="public-start-eyebrow" style={{ marginBottom: '0.75rem' }}>Pago confirmado</p>
          <h1>¡Pago Completado!</h1>
          
          {error ? (
            <Alert type="warning">
              No pudimos verificar todos los detalles del pago desde Stripe.
              {error && ` Detalle: ${error}`}
            </Alert>
          ) : (
            <Alert type="success">
              {isPaymentCompleted
                ? 'Tu pago ha sido verificado exitosamente.'
                : 'Estamos esperando la confirmación final del pago.'}
            </Alert>
          )}

          <div className="payment-details">
            <div className="detail-row">
              <span className="detail-label">Estado:</span>
              <span className="detail-value">
                {isPaymentCompleted ? (
                  <span className="status-badge completed">Pagado</span>
                ) : (
                  <span className="status-badge pending">Pendiente</span>
                )}
              </span>
            </div>
            
            {paymentData?.sessionId && (
              <div className="detail-row">
                <span className="detail-label">Sesión:</span>
                <span className="detail-value">{paymentData.sessionId}</span>
              </div>
            )}
            
            {paymentData?.timestamp && (
              <div className="detail-row">
                <span className="detail-label">Fecha y Hora:</span>
                <span className="detail-value">{paymentData.timestamp}</span>
              </div>
            )}

            {orderSummary?.pedido_id && (
              <div className="detail-row">
                <span className="detail-label">Pedido:</span>
                <span className="detail-value">{orderSummary.pedido_id}</span>
              </div>
            )}
          </div>

          {items.length > 0 && (
            <div className="payment-next-steps">
              <h3>Resumen de tu pedido</h3>
              <ul>
                {items.map((item) => (
                  <li key={item.id}>
                    {item.inventario?.nombre_producto || 'Producto'} x {item.cantidad} - Q {Number(item.subtotal ?? 0).toFixed(2)}
                  </li>
                ))}
              </ul>
              <div className="payment-details" style={{ marginTop: '1rem' }}>
                <div className="detail-row">
                  <span className="detail-label">Subtotal:</span>
                  <span className="detail-value">Q {summarySubtotal.toFixed(2)}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Descuento:</span>
                  <span className="detail-value">-Q {summaryDiscount.toFixed(2)}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Total:</span>
                  <span className="detail-value"><strong>Q {summaryTotal.toFixed(2)}</strong></span>
                </div>
              </div>
            </div>
          )}

          <div className="payment-next-steps">
            <h3>Próximos pasos:</h3>
            <ul>
              <li>
                {isPaymentCompleted
                  ? 'Recibirás un correo con el recibo de tu pago'
                  : 'El correo de recibo se enviará cuando Stripe confirme el pago'}
              </li>
              <li>Tu pedido ha sido registrado en el sistema</li>
              <li>
                {canTrackPayment
                  ? 'Podrás dar seguimiento de tu pedido desde tu cuenta'
                  : 'Podrás dar seguimiento cuando se complete la verificación del pago'}
              </li>
            </ul>
          </div>

          <div className="payment-actions">
            <Button 
              onClick={() => navigate(homePath)}
              className="btn-primary"
            >
              Ir a la página principal
            </Button>
            
            <Button 
              onClick={() => navigate(returnPath)}
              variant="secondary"
              className="btn-secondary"
            >
              Volver al catálogo
            </Button>
          </div>
        </div>
      </div>

      <div className="payment-footer">
        <p className="footer-text">
          ¿Necesitas ayuda? Contacta a nuestro equipo de soporte
        </p>
      </div>
    </div>
  );
}
