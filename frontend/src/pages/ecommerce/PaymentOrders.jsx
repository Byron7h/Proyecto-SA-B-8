import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import paymentsApi from '../../api/payments.js';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import DataTable from '../../components/ui/DataTable';
import Loading from '../../components/ui/Loading';
import '../../styles/payment.css';

export default function PaymentOrders() {
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        // Nota: Este endpoint puede no existir aún en el backend
        // Se puede implementar para obtener todas las órdenes de pago del usuario
        setOrders([]);
      } catch (err) {
        console.error('Error fetching orders:', err);
        setError('No se pudieron cargar las órdenes');
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, []);

  if (loading) {
    return <Loading message="Cargando órdenes de pago..." />;
  }

  const columns = [
    { key: 'id', label: 'ID Orden' },
    { key: 'amount', label: 'Monto', render: (value) => `Q ${Number(value).toFixed(2)}` },
    { key: 'currency', label: 'Moneda' },
    { key: 'status', label: 'Estado', render: (value) => {
      const statusMap = {
        'PENDING': { text: 'Pendiente', class: 'badge-warning' },
        'COMPLETED': { text: 'Completado', class: 'badge-success' },
        'FAILED': { text: 'Fallido', class: 'badge-danger' },
        'CANCELLED': { text: 'Cancelado', class: 'badge-info' },
        'REFUNDED': { text: 'Reembolsado', class: 'badge-secondary' },
      };
      const status = statusMap[value] || { text: value, class: 'badge-dark' };
      return <span className={`badge ${status.class}`}>{status.text}</span>;
    }},
    { key: 'createdAt', label: 'Fecha', render: (value) => new Date(value).toLocaleDateString() },
  ];

  const actions = [
    {
      label: 'Ver Detalles',
      onClick: (row) => {
        // Implementar vista de detalles
        console.log('Ver detalles:', row);
      },
    },
  ];

  return (
    <div className="payment-orders-page">
      <div className="page-header">
        <div>
          <h1>Mis Órdenes de Pago</h1>
          <p>Historial de pagos realizados</p>
        </div>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      {orders.length === 0 ? (
        <div className="empty-state">
          <h3>No tienes órdenes de pago</h3>
          <p>Cuando realices un pago, aparecerá aquí.</p>
          <Button onClick={() => navigate('/ecommerce/catalogo')}>
            Ver Catálogo
          </Button>
        </div>
      ) : (
        <DataTable columns={columns} data={orders} actions={actions} />
      )}
    </div>
  );
}
