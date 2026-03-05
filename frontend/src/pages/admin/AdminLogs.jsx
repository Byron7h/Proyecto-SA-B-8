import { useCallback, useEffect, useMemo, useState } from 'react';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import DataTable from '../../components/ui/DataTable';
import Loading from '../../components/ui/Loading';
import { usersApi } from '../../api/users';
import '../../styles/pages.css';
import './Admin.css';

const PAGE_SIZE = 20;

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

function parseLogDate(value) {
  if (!value) {
    return null;
  }

  if (value instanceof Date) {
    return value;
  }

  const raw = String(value).trim();

  if (!raw) {
    return null;
  }

  const noTimezoneMatch = raw.match(
    /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?$/,
  );

  if (noTimezoneMatch) {
    const [
      ,
      year,
      month,
      day,
      hours,
      minutes,
      seconds,
      milliseconds = '0',
    ] = noTimezoneMatch;

    const parsed = new Date(
      Date.UTC(
        Number(year),
        Number(month) - 1,
        Number(day),
        Number(hours),
        Number(minutes),
        Number(seconds),
        Number(milliseconds.padEnd(3, '0')),
      ),
    );

    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  const hasTimezone = /[zZ]|[+-]\d{2}:?\d{2}$/.test(raw);
  const normalized = hasTimezone ? raw : `${raw}Z`;
  const parsed = new Date(normalized);

  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return parsed;
}

export default function AdminLogs() {
  const [logs, setLogs] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: PAGE_SIZE });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    action: '',
    entity: '',
    userId: '',
  });

  const buildParams = useCallback((page = 1) => {
    const params = { page, limit: PAGE_SIZE };

    if (filters.action.trim()) {
      params.action = filters.action.trim();
    }

    if (filters.entity.trim()) {
      params.entity = filters.entity.trim();
    }

    if (filters.userId.trim()) {
      params.userId = Number(filters.userId.trim());
    }

    return params;
  }, [filters]);

  const fetchLogs = useCallback(async (page = 1) => {
    try {
      setLoading(true);
      setError('');
      const response = await usersApi.listLogs(buildParams(page));
      const data = resolveApiData(response);
      setLogs(data.logs || []);
      setMeta(data.meta || { total: 0, page, limit: PAGE_SIZE });
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudieron cargar los logs de usuarios.'));
    } finally {
      setLoading(false);
    }
  }, [buildParams]);

  useEffect(() => {
    fetchLogs(1);
  }, [fetchLogs]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const applyFilters = () => fetchLogs(1);

  const clearFilters = () => {
    setFilters({ action: '', entity: '', userId: '' });
    setTimeout(() => {
      fetchLogs(1);
    }, 0);
  };

  const totalPages = useMemo(() => {
    const total = meta.total || 0;
    const limit = meta.limit || PAGE_SIZE;
    return Math.max(1, Math.ceil(total / limit));
  }, [meta]);

  const currentPage = meta.page || 1;

  const formatDateTime = (value) => {
    const parsedDate = parseLogDate(value);

    if (!parsedDate) {
      return '--';
    }

    return parsedDate.toLocaleString('es-GT', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
      timeZone: 'America/Guatemala',
    });
  };

  const columns = [
    { key: 'id', label: 'ID' },
    {
      key: 'createdAt',
      label: 'Fecha',
      render: (row) => formatDateTime(row.createdAt),
    },
    {
      key: 'userId',
      label: 'Usuario',
      render: (row) => row.userId ?? '--',
    },
    { key: 'action', label: 'Acción' },
    {
      key: 'entity',
      label: 'Entidad',
      render: (row) => row.entity || '--',
    },
    {
      key: 'entityId',
      label: 'ID Entidad',
      render: (row) => row.entityId || '--',
    },
    {
      key: 'ipAddress',
      label: 'IP',
      render: (row) => row.ipAddress || '--',
    },
    {
      key: 'details',
      label: 'Detalle',
      render: (row) => (
        <span className="admin-log-details">
          {row.details ? JSON.stringify(row.details) : '--'}
        </span>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Logs de usuarios</h1>
          <p>Auditoría de acciones administrativas y eventos de autenticación.</p>
        </div>
      </div>

      {error ? <Alert type="error">{error}</Alert> : null}

      <div className="admin-panel logs-filters">
        <div className="logs-filters-row">
          <div className="filter-group">
            <label htmlFor="action">Acción</label>
            <input
              id="action"
              name="action"
              value={filters.action}
              onChange={handleChange}
              className="filter-input"
              placeholder="Ej: USER_DEACTIVATED"
            />
          </div>

          <div className="filter-group">
            <label htmlFor="entity">Entidad</label>
            <input
              id="entity"
              name="entity"
              value={filters.entity}
              onChange={handleChange}
              className="filter-input"
              placeholder="Ej: USER"
            />
          </div>

          <div className="filter-group">
            <label htmlFor="userId">Usuario ID</label>
            <input
              id="userId"
              name="userId"
              value={filters.userId}
              onChange={handleChange}
              className="filter-input"
              type="number"
              min="1"
              placeholder="Ej: 1"
            />
          </div>
        </div>

        <div className="logs-filters-actions">
          <Button onClick={applyFilters}>Filtrar</Button>
          <Button variant="secondary" onClick={clearFilters}>Limpiar</Button>
        </div>
      </div>

      {loading ? (
        <Loading message="Cargando logs..." />
      ) : (
        <>
          <DataTable columns={columns} data={logs} emptyMessage="No hay logs para los filtros seleccionados" />
          <div className="admin-pagination">
            <span>
              Página {currentPage} de {totalPages} · Total: {meta.total || 0}
            </span>
            <div className="admin-pagination-actions">
              <Button
                variant="secondary"
                onClick={() => fetchLogs(currentPage - 1)}
                disabled={currentPage <= 1}
              >
                Anterior
              </Button>
              <Button
                variant="secondary"
                onClick={() => fetchLogs(currentPage + 1)}
                disabled={currentPage >= totalPages}
              >
                Siguiente
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
