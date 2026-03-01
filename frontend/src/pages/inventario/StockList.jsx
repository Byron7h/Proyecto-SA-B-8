import { useEffect, useState, useCallback } from 'react';
import { inventarioApi } from '../../api/inventario';
import DataTable from '../../components/ui/DataTable';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Loading from '../../components/ui/Loading';
import Alert from '../../components/ui/Alert';
import Modal from '../../components/ui/Modal';
import '../../styles/pages.css';

export default function StockList() {
  const [productos, setProductos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [modal, setModal] = useState(null);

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
    try {
      await inventarioApi.notificarStock(id);
      setModal(null);
      setSuccess(`Notificacion enviada para ${nombre}`);
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Error al enviar notificacion');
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
        row.cantidad <= 100 ? (
          <Button
            size="sm"
            variant="warning"
            onClick={() =>
              setModal({
                title: 'Notificar bajo stock',
                message: `Se notificara al jefe de planificacion sobre el bajo stock de ${row.nombre_producto} (${row.cantidad} unidades).`,
                onConfirm: () => handleNotificar(row.id, row.nombre_producto),
                variant: 'warning',
              })
            }
          >
            Notificar
          </Button>
        ) : null,
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Inventario general</h1>
          <p>Stock completo de productos en inventario</p>
        </div>
      </div>

      {error && <Alert type="error">{error}</Alert>}
      {success && <Alert type="success">{success}</Alert>}

      {loading ? (
        <Loading message="Cargando inventario..." />
      ) : (
        <DataTable
          columns={columns}
          data={productos}
          emptyMessage="No hay productos en inventario"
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
