import { useEffect, useState, useCallback } from 'react';
import { planningApi } from '../../api/planning';
import DataTable from '../../components/ui/DataTable';
import Badge from '../../components/ui/Badge';
import Loading from '../../components/ui/Loading';
import Alert from '../../components/ui/Alert';
import '../../styles/pages.css';

const ACCION_LABELS = {
  CREACION: 'Creacion',
  CAMBIO_ESTADO: 'Cambio de estado',
  INICIO_MODIFICACION: 'Inicio de modificacion',
  MODIFICACION_GUARDADA: 'Modificacion guardada',
  GENERAR_NUEVA: 'Orden generada',
  'Orden eliminada': 'Eliminacion',
};

export default function PlanningLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const cargar = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const { data } = await planningApi.obtenerLogs();
      setLogs(data);
    } catch {
      setError('No se pudieron cargar los logs');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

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

  const columns = [
    {
      key: 'fecha_registro',
      label: 'Fecha',
      render: (row) => formatDate(row.fecha_registro),
    },
    {
      key: 'orden',
      label: 'Orden',
      render: (row) => row.orden?.numero_orden || '--',
    },
    {
      key: 'accion',
      label: 'Accion',
      render: (row) => ACCION_LABELS[row.accion] || row.accion,
    },
    {
      key: 'estado_anterior',
      label: 'Estado anterior',
      render: (row) =>
        row.estado_anterior ? <Badge estado={row.estado_anterior.estado} /> : '--',
    },
    {
      key: 'estado_nuevo',
      label: 'Estado nuevo',
      render: (row) =>
        row.estado_nuevo ? <Badge estado={row.estado_nuevo.estado} /> : '--',
    },
    { key: 'comentario', label: 'Comentario' },
    { key: 'realizado_por', label: 'Usuario' },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Historial de actividad</h1>
          <p>Registro de todas las acciones realizadas sobre las ordenes</p>
        </div>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      {loading ? (
        <Loading message="Cargando historial..." />
      ) : (
        <DataTable
          columns={columns}
          data={logs}
          emptyMessage="No hay registros de actividad"
        />
      )}
    </div>
  );
}
