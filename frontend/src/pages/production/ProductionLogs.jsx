import { useCallback, useEffect, useState } from 'react';
import { productionApi } from '../../api/production';
import DataTable from '../../components/ui/DataTable';
import Loading from '../../components/ui/Loading';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import '../../styles/pages.css';

export default function ProductionLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [modulo, setModulo] = useState('');

  const cargar = useCallback(async (moduloFiltro = '') => {
    try {
      setLoading(true);
      setError(null);
      const { data } = moduloFiltro
        ? await productionApi.obtenerLogsPorModulo(moduloFiltro)
        : await productionApi.obtenerLogs();
      setLogs(Array.isArray(data) ? data : data?.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudieron cargar los logs');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const aplicarFiltros = () => cargar(modulo.trim());

  const limpiarFiltros = () => {
    setModulo('');
    cargar('');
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
      key: 'fechaAccion',
      label: 'Fecha',
      render: (row) => formatDate(row.fechaAccion || row.fecha || row.createdAt || row.fecha_registro),
    },
    {
      key: 'modulo',
      label: 'Modulo',
      render: (row) => row.modulo || '--',
    },
    {
      key: 'accion',
      label: 'Accion',
      render: (row) => row.accion || row.action || '--',
    },
    {
      key: 'descripcion',
      label: 'Descripcion',
      render: (row) => row.descripcion || row.description || '--',
    },
    {
      key: 'usuarioNombre',
      label: 'Usuario',
      render: (row) => row.usuarioNombre || row.usuarioId || row.userId || '--',
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Historial de produccion</h1>
          <p>Registro de acciones del modulo de produccion</p>
        </div>
      </div>

      <div className="logs-filters">
        <div className="logs-filters-row">
          <div className="filter-group">
            <label htmlFor="filtro-modulo">Modulo</label>
            <select
              id="filtro-modulo"
              value={modulo}
              onChange={(e) => setModulo(e.target.value)}
              className="filter-input"
            >
              <option value="">Todos</option>
              <option value="FORMULAS">FORMULAS</option>
              <option value="LOTES">LOTES</option>
              <option value="ORDENES">ORDENES</option>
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
        <Loading message="Cargando logs..." />
      ) : (
        <DataTable columns={columns} data={logs} emptyMessage="No hay logs de produccion" />
      )}
    </div>
  );
}
