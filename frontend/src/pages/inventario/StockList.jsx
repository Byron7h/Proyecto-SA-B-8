import { useEffect, useState, useCallback } from 'react';
import { inventarioApi } from '../../api/inventario';
import DataTable from '../../components/ui/DataTable';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Loading from '../../components/ui/Loading';
import Alert from '../../components/ui/Alert';
import Modal from '../../components/ui/Modal';
import { useAuth } from '../../context/useAuth';
import { ROLE_NAME } from '../../constants/roles';
import '../../styles/pages.css';


export default function StockList() {
  const { user } = useAuth();
  const isSupervisorInventory = user?.rol === ROLE_NAME.SUPERVISOR_INVENTORY;

  const [productos, setProductos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [modal, setModal] = useState(null);
  const [emailNotif, setEmailNotif] = useState('');
  const [search, setSearch] = useState('');

  const cargar = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const { data } = await inventarioApi.obtenerStock();
      setProductos(data);
    } catch {
      setError('No se pudo cargar el inventario');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const handleNotificar = async (id, nombre) => {
    if (!emailNotif || !emailNotif.includes('@')) {
      setError('Ingresa un correo electrónico válido');
      return;
    }
    try {
      await inventarioApi.notificarStock(id, emailNotif);
      setModal(null);
      setEmailNotif('');
      setSuccess(`Notificación enviada para ${nombre} al correo ${emailNotif}`);
      setTimeout(() => setSuccess(null), 4000);
    } catch (err) {
      setError(err.response?.data?.message || 'Error al enviar notificación');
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

  const columns = [
    { key: 'nombre_producto', label: 'Producto' },
    { key: 'tipo_producto', label: 'Tipo' },
    { key: 'numero_lote', label: 'Lote' },
    {
      key: 'cantidad',
      label: 'Stock',
      render: (row) => (
        <span style={row.cantidad <= 100 ? { color: 'var(--color-danger)', fontWeight: 600 } : {}}>
          {row.cantidad} {row.unidad || ''}
        </span>
      ),
    },
    {
      key: 'estado',
      label: 'Estado',
      render: (row) => <Badge estado={row.estado?.estado} />,
    },
    {
      key: 'fecha_vencimiento',
      label: 'Vencimiento',
      render: (row) => formatDate(row.fecha_vencimiento),
    },
    {
      key: 'fecha_ingreso',
      label: 'Ingreso',
      render: (row) => formatDate(row.fecha_ingreso),
    },
    {
      key: 'acciones',
      label: 'Acciones',
      width: '160px',
      render: (row) =>
        isSupervisorInventory && row.cantidad <= 100 ? (
          row.notificado ? (
            <Button size="sm" variant="secondary" disabled>
              Notificado
            </Button>
          ) : (
            <Button
              size="sm"
              variant="warning"
              onClick={() => {
                setEmailNotif('');
                setModal({
                  title: 'Notificar bajo stock',
                  message: `Se notificará sobre el bajo stock de ${row.nombre_producto} (${row.cantidad} unidades).`,
                  variant: 'warning',
                  productId: row.id,
                  productName: row.nombre_producto,
                });
              }}
            >
              Notificar
            </Button>
          )
        ) : null,
    },
  ];

  // Filtrado de productos por nombre o tipo
  const productosFiltrados = productos.filter((producto) => {
    const texto = search.toLowerCase();
    return (
      producto.nombre_producto?.toLowerCase().includes(texto) ||
      producto.tipo_producto?.toLowerCase().includes(texto)
    );
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Inventario general</h1>
          <p>Productos trasladados al inventario (estado Inventariado)</p>
        </div>
      </div>

      <div style={{ marginBottom: 16, maxWidth: 320 }}>
        <input
          type="text"
          className="filter-input"
          placeholder="Buscar por producto o tipo..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {error && <Alert type="error">{error}</Alert>}
      {success && <Alert type="success">{success}</Alert>}

      {loading ? (
        <Loading message="Cargando inventario..." />
      ) : (
        <DataTable
          columns={columns}
          data={productosFiltrados}
          emptyMessage="No hay productos en inventario"
        />
      )}

      {modal && (
        <Modal
          title={modal.title}
          onConfirm={() => handleNotificar(modal.productId, modal.productName)}
          onCancel={() => { setModal(null); setEmailNotif(''); }}
          confirmText="Enviar notificación"
          confirmVariant={modal.variant}
        >
          <p>{modal.message}</p>
          <div style={{ marginTop: '12px' }}>
            <label
              htmlFor="email-notif-stock"
              style={{ display: 'block', marginBottom: '6px', fontWeight: 600, fontSize: '14px' }}
            >
              Correo electrónico destino:
            </label>
            <input
              id="email-notif-stock"
              type="email"
              placeholder="ejemplo@correo.com"
              value={emailNotif}
              onChange={(e) => setEmailNotif(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: '6px',
                border: '1px solid #d1d5db',
                fontSize: '14px',
                boxSizing: 'border-box',
              }}
            />
          </div>
        </Modal>
      )}
    </div>
  );
}
