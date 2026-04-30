import { useEffect, useState } from 'react';
import paymentsApi from '../../api/payments.js';
import PaymentStatus from '../../components/ui/PaymentStatus';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import Loading from '../../components/ui/Loading';

/**
 * Ejemplo de componente para mostrar pagos recientes en el dashboard
 * Este es un componente de referencia que puede integrarse en el dashboard
 */
export default function RecentPaymentsWidget() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [payments, setPayments] = useState([]);

  useEffect(() => {
    const fetchRecentPayments = async () => {
      try {
        // Nota: Este es un ejemplo. Necesitarías un endpoint 
        // GET /payments/my-orders o similar en el backend
        // Por ahora, mostramos un ejemplo con datos mockeados
        
        // En producción:
        // const { data } = await paymentsApi.getMyPayments();
        // setPayments(data);

        // Ejemplo con datos mockeados:
        const mockPayments = [
          {
            id: '1',
            orderId: 'ORDER-1234567890',
            amount: 59.98,
            currency: 'USD',
            status: 'COMPLETED',
            createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 días atrás
          },
          {
            id: '2',
            orderId: 'ORDER-1234567891',
            amount: 120.00,
            currency: 'USD',
            status: 'PENDING',
            createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000), // 1 hora atrás
          },
        ];

        setPayments(mockPayments);
      } catch (err) {
        console.error('Error fetching payments:', err);
        setError('No se pudieron cargar los pagos recientes');
      } finally {
        setLoading(false);
      }
    };

    fetchRecentPayments();
  }, []);

  if (loading) {
    return <Loading message="Cargando pagos recientes..." />;
  }

  return (
    <div className="recent-payments-widget">
      <h2>Pagos Recientes</h2>

      {error && <Alert type="error">{error}</Alert>}

      {payments.length === 0 ? (
        <p className="empty-message">No tienes pagos registrados aún</p>
      ) : (
        <div className="payments-list">
          {payments.map((payment) => (
            <PaymentStatus
              key={payment.id}
              status={payment.status}
              amount={payment.amount}
              currency={payment.currency}
              orderId={payment.orderId}
              date={payment.createdAt}
              compact={false}
            />
          ))}
        </div>
      )}

      <div className="widget-footer">
        <Button 
          className="btn-link"
          onClick={() => {
            // Navegar a historial de pagos completo
            console.log('Navegar a historial de pagos');
          }}
        >
          Ver todos los pagos →
        </Button>
      </div>
    </div>
  );
}

/**
 * Ejemplo de uso en el Dashboard:
 * 
 * import RecentPaymentsWidget from './RecentPaymentsWidget';
 * 
 * export default function Dashboard() {
 *   return (
 *     <div className="dashboard">
 *       {/* ... otros widgets ... */}
 *       <RecentPaymentsWidget />
 *     </div>
 *   );
 * }
 */
