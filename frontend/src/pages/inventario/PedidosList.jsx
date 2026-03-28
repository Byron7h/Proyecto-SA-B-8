import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { inventarioApi } from '../../api/inventario';
import { useAuth } from '../../context/useAuth';
import { ROLE_NAME } from '../../constants/roles';
import DataTable from '../../components/ui/DataTable';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Loading from '../../components/ui/Loading';
import Alert from '../../components/ui/Alert';
import Modal from '../../components/ui/Modal';
import '../../styles/pages.css';

export default function PedidosList() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isOperator = user?.rol === ROLE_NAME.OPERATOR_INVENTORY || user?.rol === ROLE_NAME.ADMIN;
  const [pedidos, setPedidos] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modal, setModal] = useState(null);

  const cargar = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const { data } = await inventarioApi.obtenerPedidos();
      setPedidos(data);
    } catch {
      setError('No se pudieron cargar los pedidos');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const handleEnviar = async (id) => {
    try {
      await inventarioApi.enviarPedido(id);
      setModal(null);
      cargar();
    } catch (err) {
      setError(err.response?.data?.message || 'Error al enviar el pedido');
      setModal(null);
    }
  };

  const handleFinalizar = async (id) => {
    try {
      await inventarioApi.finalizarPedido(id);
      setModal(null);
      cargar();
    } catch (err) {
      setError(err.response?.data?.message || 'Error al finalizar el pedido');
      setModal(null);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '--';
    return new Date(dateStr).toLocaleDateString('es-GT', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const getAcciones = (row) => {
    const estado = row.estado?.estado;

    if (estado === 'Pendiente') {
      return (
        <div className="table-actions">
          <Button size="sm" variant="secondary" onClick={() => navigate(`/inventario/pedidos/${row.id}`)}>
            Ver
          </Button>
          {isOperator && (
            <Button
              size="sm"
              variant="success"
              onClick={() =>
                setModal({
                  title: 'Enviar pedido',
                  message: `Se enviara el pedido ${row.numero_pedido} a distribucion.`,
                  onConfirm: () => handleEnviar(row.id),
                  variant: 'success',
                })
              }
            >
              Enviar
            </Button>
          )}
        </div>
      );
    }

    if (estado === 'En Tránsito') {
      return (
        <div className="table-actions">
          <Button size="sm" variant="secondary" onClick={() => navigate(`/inventario/pedidos/${row.id}`)}>
            Ver
          </Button>
          {isOperator && (
            <Button
              size="sm"
              variant="primary"
              onClick={() =>
                setModal({
                  title: 'Finalizar pedido',
                  message: `Se marcara el pedido ${row.numero_pedido} como entregado.`,
                  onConfirm: () => handleFinalizar(row.id),
                  variant: 'primary',
                })
              }
            >
              Finalizar
            </Button>
          )}
        </div>
      );
    }

    return (
      <Button size="sm" variant="secondary" onClick={() => navigate(`/inventario/pedidos/${row.id}`)}>
        Ver
      </Button>
    );
  };

  const calcularTotal = (detalles) => {
    if (!detalles?.length) return '--';
    const total = detalles.reduce((sum, d) => sum + Number(d.subtotal || d.cantidad * d.precio_unitario), 0);
    return `Q ${total.toFixed(2)}`;
  };

  const columns = [
    { key: 'numero_pedido', label: 'No. Pedido' },
    { key: 'nombre_cliente', label: 'Cliente' },
    { key: 'nit_cliente', label: 'NIT' },
    {
      key: 'estado',
      label: 'Estado',
      render: (row) => <Badge estado={row.estado?.estado} />,
    },
    {
      key: 'total',
      label: 'Total',
      render: (row) => calcularTotal(row.detalles),
    },
    {
      key: 'fecha_creacion',
      label: 'Creado',
      render: (row) => formatDate(row.fecha_creacion),
    },
    {
      key: 'acciones',
      label: 'Acciones',
      width: '220px',
      render: (row) => getAcciones(row),
    },
  ];

  // Filtrado de pedidos por número, cliente o NIT
  const pedidosFiltrados = pedidos.filter((pedido) => {
    const texto = search.toLowerCase();
    return (
      pedido.numero_pedido?.toLowerCase().includes(texto) ||
      pedido.nombre_cliente?.toLowerCase().includes(texto) ||
      pedido.nit_cliente?.toLowerCase().includes(texto)
    );
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Pedidos de distribucion</h1>
          <p>Gestion de pedidos de distribucion a clientes</p>
        </div>
        {isOperator && (
          <Button onClick={() => navigate('/inventario/pedidos/nuevo')}>Nuevo pedido</Button>
        )}
      </div>

      <div style={{ marginBottom: 16, maxWidth: 320 }}>
        <input
          type="text"
          className="filter-input"
          placeholder="Buscar por número, cliente o NIT..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {error && <Alert type="error">{error}</Alert>}

      {loading ? (
        <Loading message="Cargando pedidos..." />
      ) : (
        <DataTable
          columns={columns}
          data={pedidosFiltrados}
          emptyMessage="No hay pedidos registrados"
        />
      )}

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
