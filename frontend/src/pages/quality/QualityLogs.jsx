import { useCallback, useEffect, useMemo, useState } from 'react';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import DataTable from '../../components/ui/DataTable';
import Loading from '../../components/ui/Loading';
import { qualityApi } from '../../api/quality';
import '../../styles/pages.css';
import './Quality.css';

const PAGE_SIZE = 20;
const STATUS_OPTIONS = [
  { value: '', label: 'Todos' },
  { value: 'PENDING', label: 'PENDING' },
  { value: 'ANALYZING', label: 'ANALYZING' },
  { value: 'APPROVED', label: 'APPROVED' },
  { value: 'REJECTED', label: 'REJECTED' },
  { value: 'RELEASED', label: 'RELEASED' },
];

function resolveApiData(response) {
  return response?.data?.data ?? response?.data ?? {};
}

function getErrorMessage(error, fallback) {
  const responseMessage = error?.response?.data?.message;

  if (Array.isArray(responseMessage)) {
    return responseMessage.join(', ');
  }

  return responseMessage || error?.message || fallback;
}

function formatDate(value) {
  if (!value) {
    return '--';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '--';
  }

  return date.toLocaleString('es-GT', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZone: 'America/Guatemala',
  });
}

export default function QualityLogs() {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    action: '',
    status: '',
    batchReferenceId: '',
    performedBy: '',
  });

  const buildParams = useCallback((page, sourceFilters) => {
    const params = {
      page,
      limit: PAGE_SIZE,
    };

    if (sourceFilters.action.trim()) {
      params.action = sourceFilters.action.trim();
    }

    if (sourceFilters.status) {
      params.status = sourceFilters.status;
    }

    if (sourceFilters.batchReferenceId.trim()) {
      params.batchReferenceId = Number(sourceFilters.batchReferenceId.trim());
    }

    if (sourceFilters.performedBy.trim()) {
      params.performedBy = Number(sourceFilters.performedBy.trim());
    }

    return params;
  }, []);

  const fetchLogs = useCallback(async (page = 1, sourceFilters = filters) => {
    try {
      setLoading(true);
      setError('');
      const response = await qualityApi.listLogs(buildParams(page, sourceFilters));
      const data = resolveApiData(response);

      setLogs(data.logs || []);
      setPagination(
        data.pagination || {
          page,
          limit: PAGE_SIZE,
          total: 0,
          totalPages: 1,
        },
      );
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudieron cargar los logs de quality.'));
    } finally {
      setLoading(false);
    }
  }, [buildParams, filters]);

  useEffect(() => {
    fetchLogs(1);
  }, [fetchLogs]);

  const handleFilterChange = (event) => {
    const { name, value } = event.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const applyFilters = () => fetchLogs(1);

  const clearFilters = () => {
    const nextFilters = {
      action: '',
      status: '',
      batchReferenceId: '',
      performedBy: '',
    };

    setFilters(nextFilters);
    fetchLogs(1, nextFilters);
  };

  const columns = useMemo(() => [
    { key: 'id', label: 'ID' },
    {
      key: 'createdAt',
      label: 'Fecha',
      render: (row) => formatDate(row.createdAt),
    },
    {
      key: 'batchReferenceId',
      label: 'Ref lote',
      render: (row) => row.batchReferenceId || '--',
    },
    { key: 'action', label: 'Acción' },
    {
      key: 'previousStatus',
      label: 'Estado previo',
      render: (row) => row.previousStatus || '--',
    },
    {
      key: 'newStatus',
      label: 'Estado nuevo',
      render: (row) => row.newStatus || '--',
    },
    {
      key: 'performedBy',
      label: 'Usuario',
      render: (row) => row.performedBy || '--',
    },
    {
      key: 'comment',
      label: 'Comentario',
      render: (row) => row.comment || '--',
    },
    {
      key: 'details',
      label: 'Detalle',
      render: (row) => (
        <span className="quality-log-details">
          {row.details ? JSON.stringify(row.details) : '--'}
        </span>
      ),
    },
  ], []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Logs de quality</h1>
          <p>Auditoría de acciones de muestreo, análisis y liberación de lotes.</p>
        </div>
      </div>

      {error ? <Alert type="error">{error}</Alert> : null}

      <div className="quality-filters quality-filters-grid">
        <div className="quality-filter-field">
          <label htmlFor="action">Acción</label>
          <input
            id="action"
            name="action"
            value={filters.action}
            onChange={handleFilterChange}
            className="quality-input"
            placeholder="Ej: QUALITY_BATCH_ASSIGNED"
          />
        </div>

        <div className="quality-filter-field">
          <label htmlFor="status">Estado</label>
          <select
            id="status"
            name="status"
            value={filters.status}
            onChange={handleFilterChange}
            className="quality-input"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="quality-filter-field">
          <label htmlFor="batchReferenceId">Ref lote</label>
          <input
            id="batchReferenceId"
            name="batchReferenceId"
            value={filters.batchReferenceId}
            onChange={handleFilterChange}
            className="quality-input"
            type="number"
            min="1"
            placeholder="Ej: 12"
          />
        </div>

        <div className="quality-filter-field">
          <label htmlFor="performedBy">Usuario</label>
          <input
            id="performedBy"
            name="performedBy"
            value={filters.performedBy}
            onChange={handleFilterChange}
            className="quality-input"
            type="number"
            min="1"
            placeholder="Ej: 3"
          />
        </div>

        <div className="quality-filter-actions">
          <Button onClick={applyFilters}>Filtrar</Button>
          <Button variant="secondary" onClick={clearFilters}>Limpiar</Button>
        </div>
      </div>

      {loading ? (
        <Loading message="Cargando logs de quality..." />
      ) : (
        <>
          <DataTable
            columns={columns}
            data={logs}
            emptyMessage="No hay logs para mostrar"
          />

          <div className="quality-pagination">
            <Button
              variant="secondary"
              onClick={() => fetchLogs(Math.max(1, pagination.page - 1))}
              disabled={pagination.page <= 1}
            >
              Anterior
            </Button>
            <span>
              Página {pagination.page} de {pagination.totalPages || 1}
            </span>
            <Button
              variant="secondary"
              onClick={() => fetchLogs(Math.min(pagination.totalPages || 1, pagination.page + 1))}
              disabled={pagination.page >= (pagination.totalPages || 1)}
            >
              Siguiente
            </Button>
          </div>
        </>
      )}
    </div>
  );
}