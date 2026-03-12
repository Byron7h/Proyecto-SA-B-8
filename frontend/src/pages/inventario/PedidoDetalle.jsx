import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { inventarioApi } from '../../api/inventario';
import { useAuth } from '../../context/useAuth';
import { ROLE_NAME } from '../../constants/roles';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Loading from '../../components/ui/Loading';
import Alert from '../../components/ui/Alert';
import DataTable from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import '../../styles/pages.css';

export default function PedidoDetalle() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isOperator = user?.rol === ROLE_NAME.OPERATOR_INVENTORY || user?.rol === ROLE_NAME.ADMIN;
  const [pedido, setPedido] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modal, setModal] = useState(null);

  useEffect(() => {
    async function cargar() {
      try {
        const { data } = await inventarioApi.obtenerPedido(id);
        setPedido(data);
      } catch {
        setError('No se pudo cargar el pedido');
      } finally {
        setLoading(false);
      }
    }
    cargar();
  }, [id]);

  const handleEnviar = async () => {
    try {
      const { data } = await inventarioApi.enviarPedido(id);
      setPedido(data);
      setModal(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Error al enviar');
      setModal(null);
    }
  };

  const handleFinalizar = async () => {
    try {
      const { data } = await inventarioApi.finalizarPedido(id);
      setPedido(data);
      setModal(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Error al finalizar');
      setModal(null);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '--';
    return new Date(dateStr).toLocaleDateString('es-GT', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) return <Loading message="Cargando pedido..." />;
  if (error) return <Alert type="error">{error}</Alert>;
  if (!pedido) return <Alert type="error">Pedido no encontrado</Alert>;

  const estado = pedido.estado?.estado;
  const total = pedido.detalles?.reduce(
    (sum, d) => sum + Number(d.subtotal || d.cantidad * d.precio_unitario),
    0,
  );

  const detalleColumns = [
    {
      key: 'producto',
      label: 'Producto',
      render: (row) => row.inventario?.nombre_producto || '--',
    },
    {
      key: 'lote',
      label: 'Lote',
      render: (row) => row.inventario?.numero_lote || '--',
    },
    { key: 'cantidad', label: 'Cantidad' },
    {
      key: 'precio_unitario',
      label: 'Precio unit.',
      render: (row) => `Q ${Number(row.precio_unitario).toFixed(2)}`,
    },
    {
      key: 'subtotal',
      label: 'Subtotal',
      render: (row) => `Q ${Number(row.subtotal || row.cantidad * row.precio_unitario).toFixed(2)}`,
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Pedido {pedido.numero_pedido}</h1>
          <p>Detalle del pedido de distribucion</p>
        </div>
        <div className="table-actions">
          {estado === 'Pendiente' && isOperator && (
            <Button
              variant="success"
              onClick={() =>
                setModal({
                  title: 'Enviar pedido',
                  message: `Se enviara el pedido ${pedido.numero_pedido} a distribucion.`,
                  onConfirm: handleEnviar,
                  variant: 'success',
                })
              }
            >
              Enviar
            </Button>
          )}
          {estado === 'En Tránsito' && isOperator && (
            <Button
              variant="primary"
              onClick={() =>
                setModal({
                  title: 'Finalizar pedido',
                  message: `Se marcara el pedido ${pedido.numero_pedido} como entregado.`,
                  onConfirm: handleFinalizar,
                  variant: 'primary',
                })
              }
            >
              Finalizar
            </Button>
          )}
          <Button variant="secondary" onClick={() => navigate('/inventario/pedidos')}>
            Volver
          </Button>
        </div>
      </div>

      <div className="detalle-info">
        <div className="detalle-info-grid">
          <div className="detalle-field">
            <span className="detalle-label">Estado</span>
            <Badge estado={estado} />
          </div>
          <div className="detalle-field">
            <span className="detalle-label">Cliente</span>
            <span>{pedido.nombre_cliente}</span>
          </div>
          <div className="detalle-field">
            <span className="detalle-label">NIT</span>
            <span>{pedido.nit_cliente}</span>
          </div>
          <div className="detalle-field">
            <span className="detalle-label">Direccion</span>
            <span>{pedido.direccion_entrega}</span>
          </div>
          <div className="detalle-field">
            <span className="detalle-label">Fecha creacion</span>
            <span>{formatDate(pedido.fecha_creacion)}</span>
          </div>
          <div className="detalle-field">
            <span className="detalle-label">Fecha envio</span>
            <span>{formatDate(pedido.fecha_envio)}</span>
          </div>
          <div className="detalle-field">
            <span className="detalle-label">Fecha entrega</span>
            <span>{formatDate(pedido.fecha_entrega)}</span>
          </div>
          <div className="detalle-field">
            <span className="detalle-label">Total</span>
            <span style={{ fontWeight: 700 }}>Q {total?.toFixed(2)}</span>
          </div>
        </div>
      </div>

      <h3 style={{ margin: '20px 0 12px' }}>Productos del pedido</h3>
      <DataTable
        columns={detalleColumns}
        data={pedido.detalles || []}
        emptyMessage="Sin productos"
      />

      {modal && (
        <Modal
          title={modal.title}
          onConfirm={modal.onConfirm}
          onCancel={() => setModal(null)}
          confirmText="Confirmar"
          confirmVariant={modal.variant}
        >
          <p>{modal.message}</p>
        </Modal>
      )}
    </div>
  );
}
