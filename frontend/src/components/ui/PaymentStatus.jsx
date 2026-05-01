import '../ui/payment-status.css';

/**
 * Componente para mostrar el estado de un pago
 * @param {Object} props
 * @param {string} props.status - Estado del pago (PENDING, COMPLETED, FAILED, CANCELLED, REFUNDED)
 * @param {number} props.amount - Monto del pago
 * @param {string} props.currency - Moneda (USD, EUR, etc)
 * @param {string} props.orderId - ID de la orden
 * @param {Date} props.date - Fecha del pago
 * @param {boolean} props.compact - Modo compacto (card pequeña)
 */
export default function PaymentStatus({
  status = 'PENDING',
  amount = 0,
  currency = 'USD',
  orderId = '',
  date = null,
  compact = false,
}) {
  const statusConfig = {
    PENDING: {
      label: 'Pendiente',
      icon: '⏳',
      class: 'badge-warning',
      color: '#ffc107',
    },
    COMPLETED: {
      label: 'Completado',
      icon: '✓',
      class: 'badge-success',
      color: '#28a745',
    },
    FAILED: {
      label: 'Fallido',
      icon: '✗',
      class: 'badge-danger',
      color: '#dc3545',
    },
    CANCELLED: {
      label: 'Cancelado',
      icon: '⊘',
      class: 'badge-secondary',
      color: '#6c757d',
    },
    REFUNDED: {
      label: 'Reembolsado',
      icon: '↩️',
      class: 'badge-info',
      color: '#17a2b8',
    },
  };

  const config = statusConfig[status] || statusConfig.PENDING;

  if (compact) {
    return (
      <div className="payment-status-compact">
        <span className={`status-badge ${config.class}`}>
          {config.icon} {config.label}
        </span>
      </div>
    );
  }

  return (
    <div className="payment-status-card">
      <div className="status-header">
        <div className="status-icon" style={{ color: config.color }}>
          {config.icon}
        </div>
        <div className="status-title">
          <h3>{config.label}</h3>
          {date && (
            <p className="status-date">
              {new Date(date).toLocaleDateString()} {new Date(date).toLocaleTimeString()}
            </p>
          )}
        </div>
      </div>

      <div className="status-details">
        {orderId && (
          <div className="detail">
            <span className="detail-label">Orden:</span>
            <span className="detail-value">{orderId}</span>
          </div>
        )}
        <div className="detail">
          <span className="detail-label">Monto:</span>
          <span className="detail-value amount">
            {currency} {Number(amount).toFixed(2)}
          </span>
        </div>
      </div>
    </div>
  );
}
