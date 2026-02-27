import { useEffect, useState, useCallback } from 'react';
import { planningApi } from '../../api/planning';
import DataTable from '../../components/ui/DataTable';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Loading from '../../components/ui/Loading';
import Alert from '../../components/ui/Alert';
import Modal from '../../components/ui/Modal';
import '../../styles/pages.css';

export default function PlanningExpired() {
  const [ordenes, setOrdenes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [modal, setModal] = useState(null);

  const cargarCaducadas = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const { data } = await planningApi.obtenerCaducadas();
      setOrdenes(data);
    } catch {
      setError('No se pudieron cargar las ordenes caducadas');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargarCaducadas();
  }, [cargarCaducadas]);

  const handleGenerarNueva = async (id) => {
    try {
      setSuccess(null);
      await planningApi.generarNueva(id, 1);
      setModal(null);
      setSuccess('Nueva orden generada correctamente');
      cargarCaducadas();
    } catch {
      setError('Error al generar nueva orden');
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
    { key: 'numero_orden', label: 'No. Orden' },
    { key: 'producto', label: 'Producto' },
    { key: 'cantidad', label: 'Cantidad' },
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
      key: 'acciones',
      label: 'Acciones',
      width: '160px',
      render: (row) => (
        <div className="table-actions">
          <Button
            size="sm"
            variant="primary"
            onClick={() =>
              setModal({
                id: row.id,
                title: 'Generar nueva orden',
                message: `Se creara una nueva orden basada en ${row.numero_orden} con 7 dias adicionales de vencimiento.`,
              })
            }
          >
            Generar nueva
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Ordenes caducadas</h1>
          <p>Ordenes cuya fecha de vencimiento ha pasado</p>
        </div>
      </div>

      {error && <Alert type="error">{error}</Alert>}
      {success && <Alert type="success">{success}</Alert>}

      {loading ? (
        <Loading message="Cargando ordenes caducadas..." />
      ) : (
        <DataTable
          columns={columns}
          data={ordenes}
          emptyMessage="No hay ordenes caducadas"
        />
      )}

      {modal && (
        <Modal
          title={modal.title}
          onConfirm={() => handleGenerarNueva(modal.id)}
          onCancel={() => setModal(null)}
          confirmText="Generar"
        >
          {modal.message}
        </Modal>
      )}
    </div>
  );
}
