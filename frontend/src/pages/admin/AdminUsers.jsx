import { useCallback, useEffect, useMemo, useState } from 'react';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import DataTable from '../../components/ui/DataTable';
import Loading from '../../components/ui/Loading';
import Modal from '../../components/ui/Modal';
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

function toCsvValue(value) {
  if (value === null || value === undefined) {
    return '';
  }

  const normalized = String(value).replace(/"/g, '""');
  return `"${normalized}"`;
}

function buildUsersCsv(rows) {
  const headers = [
    'ID',
    'Username',
    'Nombre',
    'Correo',
    'Rol',
    'Estado',
    'Creado',
    'Motivo desactivación',
  ];

  const body = rows.map((row) => [
    row.id,
    row.username,
    `${row.firstName || ''} ${row.lastName || ''}`.trim(),
    row.email,
    row.rol || '',
    row.status,
    row.createdAt ? new Date(row.createdAt).toISOString() : '',
    row.deactivationReason || '',
  ]);

  return [headers, ...body].map((line) => line.map(toCsvValue).join(',')).join('\n');
}

function downloadTextFile(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');

  anchor.href = url;
  anchor.download = filename;
  anchor.click();

  URL.revokeObjectURL(url);
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function openUsersPdf(rows) {
  const printWindow = window.open('', '_blank', 'noopener,noreferrer');

  if (!printWindow) {
    throw new Error('No se pudo abrir la ventana de impresión');
  }

  const generatedAt = new Date().toLocaleString('es-GT');
  const tableRows = rows.map((row) => `
    <tr>
      <td>${escapeHtml(row.id)}</td>
      <td>${escapeHtml(row.username || '')}</td>
      <td>${escapeHtml(`${row.firstName || ''} ${row.lastName || ''}`.trim())}</td>
      <td>${escapeHtml(row.email || '')}</td>
      <td>${escapeHtml(row.rol || '')}</td>
      <td>${escapeHtml(row.status || '')}</td>
      <td>${escapeHtml(row.createdAt ? new Date(row.createdAt).toLocaleString('es-GT') : '')}</td>
    </tr>
  `).join('');

  printWindow.document.write(`
    <html>
      <head>
        <title>Usuarios</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 24px; color: #1A2332; }
          h1 { margin: 0 0 8px; }
          p { margin: 0 0 16px; color: #5A6A7E; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; }
          th, td { border: 1px solid #DFE3E8; padding: 8px; text-align: left; }
          th { background: #F4F6F9; }
        </style>
      </head>
      <body>
        <h1>Listado de usuarios</h1>
        <p>Generado: ${escapeHtml(generatedAt)}</p>
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Username</th>
              <th>Nombre</th>
              <th>Correo</th>
              <th>Rol</th>
              <th>Estado</th>
              <th>Creado</th>
            </tr>
          </thead>
          <tbody>${tableRows}</tbody>
        </table>
      </body>
    </html>
  `);

  printWindow.document.close();
  printWindow.focus();
  printWindow.print();
}

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: PAGE_SIZE });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [exporting, setExporting] = useState(false);

  const [filters, setFilters] = useState({
    estado: '',
    rol: '',
    nombre: '',
    correo: '',
  });

  const [createForm, setCreateForm] = useState({
    firstName: '',
    lastName: '',
    dpi: '',
    email: '',
    phone: '',
    address: '',
    roleId: '',
  });

  const [creating, setCreating] = useState(false);
  const [deactivationTarget, setDeactivationTarget] = useState(null);
  const [deactivationReason, setDeactivationReason] = useState('');
  const [reactivationTarget, setReactivationTarget] = useState(null);

  const buildListParams = useCallback((page = 1, limit = PAGE_SIZE) => {
    const params = { page, limit };

    if (filters.estado.trim()) {
      params.estado = filters.estado.trim();
    }

    if (filters.rol.trim()) {
      params.rol = filters.rol.trim();
    }

    if (filters.nombre.trim()) {
      params.nombre = filters.nombre.trim();
    }

    if (filters.correo.trim()) {
      params.correo = filters.correo.trim();
    }

    return params;
  }, [filters]);

  const fetchRoles = useCallback(async () => {
    const response = await usersApi.listRoles();
    const data = resolveApiData(response);
    setRoles(data.roles || []);
  }, []);

  const fetchUsers = useCallback(async (page = 1) => {
    try {
      setLoading(true);
      setError('');
      const response = await usersApi.listUsers(buildListParams(page));
      const data = resolveApiData(response);

      setUsers(data.users || []);
      setMeta(data.meta || { total: 0, page, limit: PAGE_SIZE });
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo cargar la lista de usuarios.'));
    } finally {
      setLoading(false);
    }
  }, [buildListParams]);

  useEffect(() => {
    async function loadInitial() {
      await Promise.all([fetchRoles(), fetchUsers(1)]);
    }

    loadInitial();
  }, [fetchRoles, fetchUsers]);

  const totalPages = useMemo(() => {
    const total = meta.total || 0;
    const limit = meta.limit || PAGE_SIZE;
    return Math.max(1, Math.ceil(total / limit));
  }, [meta]);

  const currentPage = meta.page || 1;

  const handleFilterChange = (event) => {
    const { name, value } = event.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const applyFilters = () => {
    fetchUsers(1);
  };

  const clearFilters = () => {
    setFilters({ estado: '', rol: '', nombre: '', correo: '' });
    setTimeout(() => {
      fetchUsers(1);
    }, 0);
  };

  const handleCreateFormChange = (event) => {
    const { name, value } = event.target;
    setCreateForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleCreateEmployee = async (event) => {
    event.preventDefault();
    setCreating(true);
    setError('');
    setFeedback('');

    try {
      await usersApi.createEmployee({
        firstName: createForm.firstName.trim(),
        lastName: createForm.lastName.trim(),
        dpi: createForm.dpi.trim(),
        email: createForm.email.trim(),
        phone: createForm.phone.trim(),
        address: createForm.address.trim(),
        roleId: Number(createForm.roleId),
      });

      setFeedback('Empleado creado correctamente.');
      setCreateForm({
        firstName: '',
        lastName: '',
        dpi: '',
        email: '',
        phone: '',
        address: '',
        roleId: '',
      });

      fetchUsers(1);
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo crear el empleado.'));
    } finally {
      setCreating(false);
    }
  };

  const handleDeactivate = async () => {
    if (!deactivationTarget) {
      return;
    }

    if (deactivationReason.trim().length < 3) {
      setError('La razón de desactivación debe tener al menos 3 caracteres.');
      return;
    }

    try {
      setError('');
      setFeedback('');
      await usersApi.deactivateUser(deactivationTarget.id, {
        reason: deactivationReason.trim(),
      });

      setFeedback('Usuario desactivado correctamente.');
      setDeactivationTarget(null);
      setDeactivationReason('');
      fetchUsers(currentPage);
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo desactivar el usuario.'));
    }
  };

  const handleReactivate = async () => {
    if (!reactivationTarget) {
      return;
    }

    try {
      setError('');
      setFeedback('');
      await usersApi.reactivateUser(reactivationTarget.id);
      setFeedback('Usuario reactivado correctamente.');
      setReactivationTarget(null);
      fetchUsers(currentPage);
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo reactivar el usuario.'));
    }
  };

  const fetchAllFilteredUsers = async () => {
    const firstResponse = await usersApi.listUsers(buildListParams(1, 100));
    const firstData = resolveApiData(firstResponse);

    const total = firstData.meta?.total || 0;
    const limit = firstData.meta?.limit || 100;
    const firstPageUsers = firstData.users || [];

    if (total <= limit) {
      return firstPageUsers;
    }

    const totalPagesForExport = Math.ceil(total / limit);
    const pendingRequests = [];

    for (let page = 2; page <= totalPagesForExport; page += 1) {
      pendingRequests.push(usersApi.listUsers(buildListParams(page, limit)));
    }

    const responses = await Promise.all(pendingRequests);
    const merged = [...firstPageUsers];

    responses.forEach((response) => {
      const data = resolveApiData(response);
      merged.push(...(data.users || []));
    });

    return merged;
  };

  const handleExportCsv = async () => {
    try {
      setExporting(true);
      setError('');
      const allUsers = await fetchAllFilteredUsers();
      const csv = buildUsersCsv(allUsers);
      downloadTextFile(csv, 'usuarios.csv', 'text/csv;charset=utf-8');
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo exportar CSV.'));
    } finally {
      setExporting(false);
    }
  };

  const handleExportPdf = async () => {
    try {
      setExporting(true);
      setError('');
      const allUsers = await fetchAllFilteredUsers();
      openUsersPdf(allUsers);
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo exportar PDF.'));
    } finally {
      setExporting(false);
    }
  };

  const columns = [
    { key: 'id', label: 'ID' },
    { key: 'username', label: 'Usuario' },
    {
      key: 'nombre',
      label: 'Nombre',
      render: (row) => `${row.firstName || ''} ${row.lastName || ''}`.trim() || '--',
    },
    { key: 'email', label: 'Correo' },
    {
      key: 'rol',
      label: 'Rol',
      render: (row) => row.rol || '--',
    },
    {
      key: 'status',
      label: 'Estado',
      render: (row) => (
        <span className={`admin-status ${row.status === 'ACTIVE' ? 'admin-status-active' : 'admin-status-inactive'}`}>
          {row.status === 'ACTIVE' ? 'Activo' : row.status === 'INACTIVE' ? 'Inactivo' : row.status}
        </span>
      ),
    },
    {
      key: 'acciones',
      label: 'Acciones',
      width: '180px',
      render: (row) => (
        <div className="table-actions">
          {row.status === 'INACTIVE' ? (
            <Button size="sm" variant="success" onClick={() => setReactivationTarget(row)}>
              Reactivar
            </Button>
          ) : (
            <Button size="sm" variant="danger" onClick={() => setDeactivationTarget(row)}>
              Desactivar
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Administración de usuarios</h1>
          <p>Gestión de empleados, estado de usuarios, filtros y exportación.</p>
        </div>
      </div>

      {error ? <Alert type="error">{error}</Alert> : null}
      {feedback ? <Alert type="success">{feedback}</Alert> : null}

      <div className="admin-panel admin-panel-form">
        <h3>Crear empleado</h3>
        <form className="admin-grid-form" onSubmit={handleCreateEmployee}>
          <div className="form-group">
            <label htmlFor="firstName">Nombres</label>
            <input id="firstName" name="firstName" value={createForm.firstName} onChange={handleCreateFormChange} required />
          </div>

          <div className="form-group">
            <label htmlFor="lastName">Apellidos</label>
            <input id="lastName" name="lastName" value={createForm.lastName} onChange={handleCreateFormChange} required />
          </div>

          <div className="form-group">
            <label htmlFor="dpi">DPI</label>
            <input id="dpi" name="dpi" value={createForm.dpi} onChange={handleCreateFormChange} required />
          </div>

          <div className="form-group">
            <label htmlFor="email">Correo</label>
            <input id="email" name="email" type="email" value={createForm.email} onChange={handleCreateFormChange} required />
          </div>

          <div className="form-group">
            <label htmlFor="phone">Teléfono</label>
            <input id="phone" name="phone" value={createForm.phone} onChange={handleCreateFormChange} pattern="\d{8}" maxLength={8} required />
          </div>

          <div className="form-group">
            <label htmlFor="roleId">Rol</label>
            <select id="roleId" name="roleId" value={createForm.roleId} onChange={handleCreateFormChange} required>
              <option value="">Seleccionar rol</option>
              {roles.map((role) => (
                <option key={role.id} value={role.id}>{role.name}</option>
              ))}
            </select>
          </div>

          <div className="form-group admin-form-full">
            <label htmlFor="address">Dirección</label>
            <input id="address" name="address" value={createForm.address} onChange={handleCreateFormChange} required />
          </div>

          <div className="form-actions admin-form-full">
            <Button type="submit" disabled={creating}>
              {creating ? 'Creando...' : 'Crear empleado'}
            </Button>
          </div>
        </form>
      </div>

      <div className="admin-panel logs-filters">
        <div className="logs-filters-row">
          <div className="filter-group">
            <label htmlFor="estado">Estado</label>
            <select id="estado" name="estado" value={filters.estado} onChange={handleFilterChange} className="filter-input">
              <option value="">Todos</option>
              <option value="ACTIVE">Activo</option>
              <option value="INACTIVE">Inactivo</option>
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="rol">Rol</label>
            <select id="rol" name="rol" value={filters.rol} onChange={handleFilterChange} className="filter-input">
              <option value="">Todos</option>
              {roles.map((role) => (
                <option key={role.id} value={role.name}>{role.name}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="nombre">Nombre</label>
            <input id="nombre" name="nombre" value={filters.nombre} onChange={handleFilterChange} className="filter-input" />
          </div>

          <div className="filter-group">
            <label htmlFor="correo">Correo</label>
            <input id="correo" name="correo" value={filters.correo} onChange={handleFilterChange} className="filter-input" />
          </div>
        </div>

        <div className="logs-filters-actions">
          <Button onClick={applyFilters}>Filtrar</Button>
          <Button onClick={clearFilters} variant="secondary">Limpiar</Button>
          <Button onClick={handleExportCsv} variant="secondary" disabled={exporting}>Exportar CSV</Button>
          <Button onClick={handleExportPdf} variant="secondary" disabled={exporting}>Exportar PDF</Button>
        </div>
      </div>

      {loading ? (
        <Loading message="Cargando usuarios..." />
      ) : (
        <>
          <DataTable columns={columns} data={users} emptyMessage="No hay usuarios para los filtros seleccionados" />
          <div className="admin-pagination">
            <span>
              Página {currentPage} de {totalPages} · Total: {meta.total || 0}
            </span>
            <div className="admin-pagination-actions">
              <Button
                variant="secondary"
                onClick={() => fetchUsers(currentPage - 1)}
                disabled={currentPage <= 1}
              >
                Anterior
              </Button>
              <Button
                variant="secondary"
                onClick={() => fetchUsers(currentPage + 1)}
                disabled={currentPage >= totalPages}
              >
                Siguiente
              </Button>
            </div>
          </div>
        </>
      )}

      {deactivationTarget ? (
        <Modal
          title="Desactivar usuario"
          confirmText="Desactivar"
          confirmVariant="danger"
          onCancel={() => {
            setDeactivationTarget(null);
            setDeactivationReason('');
          }}
          onConfirm={handleDeactivate}
        >
          <p className="admin-modal-text">
            Vas a desactivar a <strong>{deactivationTarget.username}</strong>.
          </p>
          <div className="form-group">
            <label htmlFor="deactivationReason">Razón</label>
            <input
              id="deactivationReason"
              value={deactivationReason}
              onChange={(event) => setDeactivationReason(event.target.value)}
              minLength={3}
              required
            />
          </div>
        </Modal>
      ) : null}

      {reactivationTarget ? (
        <Modal
          title="Reactivar usuario"
          confirmText="Reactivar"
          confirmVariant="success"
          onCancel={() => setReactivationTarget(null)}
          onConfirm={handleReactivate}
        >
          <p className="admin-modal-text">
            ¿Confirmas reactivar a <strong>{reactivationTarget.username}</strong>?
          </p>
        </Modal>
      ) : null}
    </div>
  );
}
