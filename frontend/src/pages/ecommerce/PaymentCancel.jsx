import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import '../../styles/payment.css';

export default function PaymentCancel() {
  const navigate = useNavigate();
  const [countdown, setCountdown] = useState(10);

  useEffect(() => {
    // Countdown para redirigir automáticamente
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          navigate('/ecommerce/carrito');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [navigate]);

  return (
    <div className="payment-page">
      <div className="payment-result cancelled">
        <div className="result-icon">
          <svg 
            className="cancel-icon" 
            viewBox="0 0 24 24" 
            fill="none" 
            stroke="currentColor" 
            strokeWidth="2"
          >
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="15" y1="9" x2="9" y2="15"></line>
            <line x1="9" y1="9" x2="15" y2="15"></line>
          </svg>
        </div>

        <div className="result-content">
          <h1>Pago Cancelado</h1>
          
          <Alert type="warning">
            Cancelaste el proceso de pago. Tu carrito ha sido guardado y puedes
            intentar nuevamente cuando estés listo.
          </Alert>

          <div className="cancel-info">
            <p>
              Si tienes problemas durante el pago, por favor:
            </p>
            <ul>
              <li>Verifica tu información de tarjeta</li>
              <li>Asegúrate de tener fondos disponibles</li>
              <li>Contacta a tu banco si el problema persiste</li>
            </ul>
          </div>

          <div className="payment-actions">
            <Button 
              onClick={() => navigate('/ecommerce/carrito')}
              className="btn-primary"
            >
              Volver al Carrito
            </Button>
            
            <Button 
              onClick={() => navigate('/ecommerce/catalogo')}
              variant="secondary"
              className="btn-secondary"
            >
              Ver Catálogo
            </Button>
          </div>

          <p className="redirect-message">
            Te redirigiremos al carrito en {countdown} segundo{countdown !== 1 ? 's' : ''}...
          </p>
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
