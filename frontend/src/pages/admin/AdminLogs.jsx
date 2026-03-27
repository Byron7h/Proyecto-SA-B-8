import { useCallback, useEffect, useMemo, useState } from 'react';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import DataTable from '../../components/ui/DataTable';
import Loading from '../../components/ui/Loading';
import { usersApi } from '../../api/users';
import '../../styles/pages.css';
import './Admin.css';

const PAGE_SIZE = 20;
const ACTION_OPTIONS = [
  { value: '', label: 'Todas' },
  { value: 'LOGIN_SUCCESS', label: 'LOGIN_SUCCESS' },
  { value: 'LOGIN_FAILED', label: 'LOGIN_FAILED' },
  { value: 'USER_REGISTERED_BY_ADMIN', label: 'USER_REGISTERED_BY_ADMIN' },
  { value: 'USER_REGISTERED_CLIENT', label: 'USER_REGISTERED_CLIENT' },
  { value: 'USER_PROFILE_UPDATED', label: 'USER_PROFILE_UPDATED' },
  { value: 'USER_DEACTIVATED', label: 'USER_DEACTIVATED' },
  { value: 'USER_REACTIVATED', label: 'USER_REACTIVATED' },
  { value: 'USER_EMAIL_VERIFIED', label: 'USER_EMAIL_VERIFIED' },
  {
    value: 'USER_EMAIL_VERIFICATION_RESENT',
    label: 'USER_EMAIL_VERIFICATION_RESENT',
  },
  { value: 'USER_PASSWORD_SETUP_RESENT', label: 'USER_PASSWORD_SETUP_RESENT' },
  {
    value: 'USER_PASSWORD_RESET_REQUESTED',
    label: 'USER_PASSWORD_RESET_REQUESTED',
  },
  { value: 'USER_PASSWORD_RESET_SUCCESS', label: 'USER_PASSWORD_RESET_SUCCESS' },
  { value: 'USER_INITIAL_PASSWORD_SET', label: 'USER_INITIAL_PASSWORD_SET' },
];

const DOMAIN_OPTIONS = [
  { value: '', label: 'Todos' },
  { value: 'TICKETS', label: 'Relacionados con tickets' },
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
  const [userOptions, setUserOptions] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: PAGE_SIZE });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    domain: '',
    action: '',
    fechaInicio: '',
    fechaFin: '',
    userId: '',
  });

  const buildParamsFromFilters = useCallback((page, sourceFilters) => {
    const params = { page, limit: PAGE_SIZE };

    if (sourceFilters.domain.trim()) {
      params.domain = sourceFilters.domain.trim();
    }

    if (sourceFilters.action.trim()) {
      params.action = sourceFilters.action.trim();
    }

    if (sourceFilters.fechaInicio) {
      params.fechaInicio = sourceFilters.fechaInicio;
    }

    if (sourceFilters.fechaFin) {
      params.fechaFin = sourceFilters.fechaFin;
    }

    if (sourceFilters.userId.trim()) {
      params.userId = Number(sourceFilters.userId.trim());
    }

    return params;
  }, []);

  const fetchLogs = useCallback(async (page = 1, sourceFilters = filters) => {
    try {
      setLoading(true);
      setError('');
      const response = await usersApi.listLogs(
        buildParamsFromFilters(page, sourceFilters),
      );
      const data = resolveApiData(response);
      setLogs(data.logs || []);
      setMeta(data.meta || { total: 0, page, limit: PAGE_SIZE });
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudieron cargar los logs de usuarios.'));
    } finally {
      setLoading(false);
    }
  }, [buildParamsFromFilters, filters]);

  const fetchUserOptions = useCallback(async () => {
    try {
      const response = await usersApi.listOptions({ estado: 'ACTIVE' });
      const data = resolveApiData(response);
      setUserOptions(data.options || []);
    } catch {
      setUserOptions([]);
    }
  }, []);

  useEffect(() => {
    fetchUserOptions();
    fetchLogs(1);
  }, [fetchLogs, fetchUserOptions]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const applyFilters = () => fetchLogs(1);

  const clearFilters = () => {
    const nextFilters = {
      domain: '',
      action: '',
      fechaInicio: '',
      fechaFin: '',
      userId: '',
    };

    setFilters(nextFilters);
    fetchLogs(1, nextFilters);
  };

  const totalPages = useMemo(() => {
    const total = meta.total || 0;
    const limit = meta.limit || PAGE_SIZE;
    return Math.max(1, Math.ceil(total / limit));
  }, [meta]);

  const currentPage = meta.page || 1;

  const userLabelById = useMemo(() => {
    return userOptions.reduce((acc, option) => {
      acc[String(option.value)] = option.label;
      return acc;
    }, {});
  }, [userOptions]);

  const renderUserFromId = useCallback((value) => {
    if (value === null || value === undefined || value === '') {
      return '--';
    }

    const key = String(value);
    return userLabelById[key] || key;
  }, [userLabelById]);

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
      render: (row) => renderUserFromId(row.userId),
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
      render: (row) => {
        if (!row.entityId) {
          return '--';
        }

        if (row.entity === 'USER') {
          return renderUserFromId(row.entityId);
        }

        return row.entityId;
      },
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
            <label htmlFor="domain">Dominio</label>
            <select
              id="domain"
              name="domain"
              value={filters.domain}
              onChange={handleChange}
              className="filter-input"
            >
              {DOMAIN_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="action">Acción</label>
            <select
              id="action"
              name="action"
              value={filters.action}
              onChange={handleChange}
              className="filter-input"
            >
              {ACTION_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="fechaInicio">Fecha inicio</label>
            <input
              id="fechaInicio"
              name="fechaInicio"
              value={filters.fechaInicio}
              onChange={handleChange}
              className="filter-input"
              type="date"
            />
          </div>

          <div className="filter-group">
            <label htmlFor="fechaFin">Fecha fin</label>
            <input
              id="fechaFin"
              name="fechaFin"
              value={filters.fechaFin}
              onChange={handleChange}
              className="filter-input"
              type="date"
            />
          </div>

          <div className="filter-group">
            <label htmlFor="userId">Usuario</label>
            <select
              id="userId"
              name="userId"
              value={filters.userId}
              onChange={handleChange}
              className="filter-input"
            >
              <option value="">Todos</option>
              {userOptions.map((option) => (
                <option key={option.value} value={String(option.value)}>
                  {option.label}
                </option>
              ))}
            </select>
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
