import { useEffect, useState, useCallback } from 'react';
import { planningApi } from '../../api/planning';
import DataTable from '../../components/ui/DataTable';
import Badge from '../../components/ui/Badge';
import Loading from '../../components/ui/Loading';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import '../../styles/pages.css';

const ACCION_LABELS = {
  CREACION: 'Creacion',
  CAMBIO_ESTADO: 'Cambio de estado',
  INICIO_MODIFICACION: 'Inicio de modificacion',
  MODIFICACION_GUARDADA: 'Modificacion guardada',
  GENERAR_NUEVA: 'Orden generada',
  'Orden eliminada': 'Eliminacion',
};

const ACCION_OPTIONS = [
  { value: '', label: 'Todas las acciones' },
  { value: 'CREACION', label: 'Creacion' },
  { value: 'CAMBIO_ESTADO', label: 'Cambio de estado' },
  { value: 'INICIO_MODIFICACION', label: 'Inicio de modificacion' },
  { value: 'MODIFICACION_GUARDADA', label: 'Modificacion guardada' },
  { value: 'GENERAR_NUEVA', label: 'Orden generada' },
  { value: 'Orden eliminada', label: 'Eliminacion' },
];

export default function PlanningLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filtros
  const [filtroUsuario, setFiltroUsuario] = useState('');
  const [filtroFechaInicio, setFiltroFechaInicio] = useState('');
  const [filtroFechaFin, setFiltroFechaFin] = useState('');
  const [filtroAccion, setFiltroAccion] = useState('');

  const cargar = useCallback(async (filtros = {}) => {
    try {
      setLoading(true);
      setError(null);
      const { data } = await planningApi.obtenerLogs(filtros);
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

  const aplicarFiltros = () => {
    const filtros = {};
    if (filtroUsuario.trim()) filtros.usuario = filtroUsuario.trim();
    if (filtroFechaInicio) filtros.fechaInicio = filtroFechaInicio;
    if (filtroFechaFin) filtros.fechaFin = filtroFechaFin;
    if (filtroAccion) filtros.accion = filtroAccion;
    cargar(filtros);
  };

  const limpiarFiltros = () => {
    setFiltroUsuario('');
    setFiltroFechaInicio('');
    setFiltroFechaFin('');
    setFiltroAccion('');
    cargar();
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

      {/* Filtros */}
      <div className="logs-filters">
        <div className="logs-filters-row">
          <div className="filter-group">
            <label htmlFor="filtro-usuario">Usuario (ID)</label>
            <input
              id="filtro-usuario"
              type="number"
              placeholder="Ej: 1"
              value={filtroUsuario}
              onChange={(e) => setFiltroUsuario(e.target.value)}
              className="filter-input"
              min="1"
            />
          </div>

          <div className="filter-group">
            <label htmlFor="filtro-fecha-inicio">Fecha inicio</label>
            <input
              id="filtro-fecha-inicio"
              type="date"
              value={filtroFechaInicio}
              onChange={(e) => setFiltroFechaInicio(e.target.value)}
              className="filter-input"
            />
          </div>

          <div className="filter-group">
            <label htmlFor="filtro-fecha-fin">Fecha fin</label>
            <input
              id="filtro-fecha-fin"
              type="date"
              value={filtroFechaFin}
              onChange={(e) => setFiltroFechaFin(e.target.value)}
              className="filter-input"
            />
          </div>

          <div className="filter-group">
            <label htmlFor="filtro-accion">Tipo de accion</label>
            <select
              id="filtro-accion"
              value={filtroAccion}
              onChange={(e) => setFiltroAccion(e.target.value)}
              className="filter-input"
            >
              {ACCION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="logs-filters-actions">
          <Button onClick={aplicarFiltros} variant="primary">
            Filtrar
          </Button>
          <Button onClick={limpiarFiltros} variant="secondary">
            Limpiar
          </Button>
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
