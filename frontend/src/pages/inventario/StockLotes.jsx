import { useEffect, useState, useCallback } from 'react';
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

export default function StockLotes() {
  const { user } = useAuth();
  const isSupervisor = user?.rol === ROLE_NAME.SUPERVISOR_INVENTORY || user?.rol === ROLE_NAME.ADMIN;
  const [lotes, setLotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [modal, setModal] = useState(null);

  const cargar = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const { data } = await inventarioApi.obtenerLotes();
      setLotes(data);
    } catch {
      setError('No se pudo cargar los lotes');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const handleTrasladar = async (id, nombre) => {
    try {
      await inventarioApi.trasladarLote(id);
      setModal(null);
      setSuccess(`Lote "${nombre}" trasladado a inventario exitosamente`);
      setTimeout(() => setSuccess(null), 4000);
      cargar();
    } catch (err) {
      setError(err.response?.data?.message || 'Error al trasladar lote');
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
    { key: 'numero_lote', label: 'No. Lote' },
    {
      key: 'cantidad',
      label: 'Cantidad',
      render: (row) => (
        <span>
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
      width: '200px',
      render: (row) => isSupervisor ? (
        <Button
          size="sm"
          variant="primary"
          onClick={() =>
            setModal({
              title: 'Trasladar a inventario',
              message: `¿Deseas trasladar el lote "${row.numero_lote}" (${row.nombre_producto}, ${row.cantidad} ${row.unidad || 'unidades'}) al inventario?`,
              onConfirm: () => handleTrasladar(row.id, row.nombre_producto),
              variant: 'primary',
            })
          }
        >
          Trasladar a inventario
        </Button>
      ) : null,
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Stock por lote</h1>
          <p>Lotes liberados pendientes de traslado a inventario</p>
        </div>
      </div>

      {error && <Alert type="error">{error}</Alert>}
      {success && <Alert type="success">{success}</Alert>}

      {loading ? (
        <Loading message="Cargando lotes..." />
      ) : (
        <DataTable
          columns={columns}
          data={lotes}
          emptyMessage="No hay lotes pendientes de traslado"
        />
      )}

      {modal && (
        <Modal
          title={modal.title}
          onConfirm={modal.onConfirm}
          onCancel={() => setModal(null)}
          confirmText="Trasladar"
          confirmVariant={modal.variant}
        >
          <p>{modal.message}</p>
        </Modal>
      )}
    </div>
  );
}
