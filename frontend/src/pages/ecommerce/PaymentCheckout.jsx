import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import paymentsApi from '../../api/payments.js';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import Loading from '../../components/ui/Loading';
import '../../styles/payment.css';

const GTQ_TO_USD_RATE = Number(import.meta.env.VITE_GTQ_TO_USD_RATE || 7.9458);

const gtqToUsd = (amount) => Number((Number(amount) / GTQ_TO_USD_RATE).toFixed(2));

export default function PaymentCheckout() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState(null);
  const [paymentData, setPaymentData] = useState(null);
  const [cartData, setCartData] = useState(null);

  useEffect(() => {
    // Obtener datos del carrito desde sessionStorage o localStorage
    const storedCartData = sessionStorage.getItem('paymentCartData');
    if (storedCartData) {
      try {
        const data = JSON.parse(storedCartData);
        setCartData(data);
      } catch (err) {
        setError('No se pudieron cargar los datos del carrito');
      }
    }
    setLoading(false);
  }, []);

  const handleCheckout = async () => {
    if (!cartData) {
      setError('No hay datos del carrito');
      return;
    }

    setProcessing(true);
    setError(null);

    try {
      const response = await paymentsApi.createCheckoutFromCart(cartData);
      
      if (response.data?.url) {
        // Redirigir a Stripe Checkout
        window.location.href = response.data.url;
      } else {
        setError('No se pudo obtener la URL de pago');
      }
    } catch (err) {
      console.error('Error al crear sesión de pago:', err);
      setError(
        err.response?.data?.message ||
        'No se pudo iniciar el proceso de pago'
      );
    } finally {
      setProcessing(false);
    }
  };

  const handleCancel = () => {
    sessionStorage.removeItem('paymentCartData');
    navigate('/ecommerce/carrito');
  };

  if (loading) {
    return <Loading message="Cargando información de pago..." />;
  }

  if (!cartData) {
    return (
      <div className="payment-page">
        <Alert type="error">
          No hay datos del carrito para procesar el pago
        </Alert>
        <Button onClick={() => navigate('/ecommerce/carrito')}>
          Volver al carrito
        </Button>
      </div>
    );
  }

  const items = cartData.items || [];
  const total = cartData.resumen?.total || 0;
  const totalUsd = gtqToUsd(total);

  return (
    <div className="payment-page">
      <div className="page-header">
        <div>
          <h1>Resumen de Pago</h1>
          <p>Revisa tu información antes de proceder</p>
        </div>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      <div className="payment-container">
        <div className="payment-summary">
          <h2>Resumen de tu compra</h2>
          
          <div className="payment-items">
            {items.map((item) => (
              <div key={item.id} className="payment-item">
                <div className="payment-item-info">
                  <h4>{item.inventario?.nombre_producto || 'Producto'}</h4>
                  <p>Cantidad: {item.cantidad}</p>
                </div>
                <div className="payment-item-price">
                  <span>Q {Number(item.subtotal).toFixed(2)}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="payment-totals">
            <div className="total-row">
              <span>Subtotal:</span>
              <strong>Q {Number(cartData.resumen?.subtotal || 0).toFixed(2)}</strong>
            </div>
            <div className="total-row">
              <span>Descuento:</span>
              <strong className="discount">
                -Q {Number(cartData.resumen?.descuento_total || 0).toFixed(2)}
              </strong>
            </div>
            <div className="total-row total">
              <span>Total a pagar:</span>
              <strong>Q {Number(total).toFixed(2)}</strong>
            </div>
          </div>

          <div className="payment-info">
            <h3>Equivalente en Stripe</h3>
            <p>
              <strong>Conversión usada:</strong> 1 USD = Q {GTQ_TO_USD_RATE.toFixed(4)}
            </p>
            <p>
              <strong>Total en Stripe:</strong> US$ {totalUsd.toFixed(2)}
            </p>
          </div>

          <div className="payment-info">
            <h3>Información de envío</h3>
            <p>
              <strong>Cliente:</strong> {cartData.nombre_cliente || 'No especificado'}
            </p>
            <p>
              <strong>NIT:</strong> {cartData.nit_cliente || 'No especificado'}
            </p>
            <p>
              <strong>Dirección:</strong> {cartData.direccion_entrega || 'No especificada'}
            </p>
          </div>
        </div>

        <div className="payment-section">
          <div className="payment-method-card">
            <div className="payment-method-header">
              <h3>Método de Pago</h3>
              <span className="stripe-badge">
                <img 
                  src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%235469d4' d='M13 9H11v2h2zm-2 4H9v2h2zm4-4h-2v2h2zm0 4h-2v2h2z'/%3E%3C/svg%3E"
                  alt="Stripe"
                  className="stripe-logo"
                />
                Procesado por Stripe
              </span>
            </div>
            
            <div className="payment-method-info">
              <p className="info-text">
                ✓ Conexión segura con Stripe
              </p>
              <p className="info-text">
                ✓ Acepta tarjetas de crédito y débito
              </p>
              <p className="info-text">
                ✓ Tus datos están protegidos
              </p>
            </div>

            <div className="payment-actions">
              <Button
                onClick={handleCheckout}
                disabled={processing}
                className="btn-primary"
              >
                {processing ? 'Procesando...' : 'Ir a Pagar con Stripe'}
              </Button>
              
              <Button
                onClick={handleCancel}
                disabled={processing}
                className="btn-secondary"
                variant="secondary"
              >
                Volver al Carrito
              </Button>
            </div>

            <p className="payment-note">
              Serás redirigido a la página segura de Stripe para completar tu pago.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
