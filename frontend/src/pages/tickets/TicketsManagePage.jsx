import { useCallback, useEffect, useMemo, useState } from 'react';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import DataTable from '../../components/ui/DataTable';
import Loading from '../../components/ui/Loading';
import Modal from '../../components/ui/Modal';
import { ticketsApi } from '../../api/tickets';
import { usersApi } from '../../api/users';
import { useAuth } from '../../context/useAuth';
import { ROLE_NAME } from '../../constants/roles';
import {
  PAGE_SIZE,
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
  dateTimeLabel,
  getErrorMessage,
  getAllowedStatusOptions,
  getStatusClassName,
  priorityLabel,
  resolveApiData,
  statusLabel,
} from './ticketsUtils';
import '../../styles/pages.css';
import './TicketsWorkspace.css';

export default function TicketsManagePage() {
  const { user } = useAuth();
  const currentRole = user?.rol;
  const isAdmin = currentRole === ROLE_NAME.ADMIN;
  const isServiceDesk = currentRole === ROLE_NAME.SERVICE_DESK;
  const canSeePriority = isAdmin || isServiceDesk;

  const [loadingList, setLoadingList] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [tickets, setTickets] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: PAGE_SIZE });
  const [incidentTypes, setIncidentTypes] = useState([]);
  const [assigneeOptions, setAssigneeOptions] = useState([]);

  const [adminFilters, setAdminFilters] = useState({
    status: '',
    type: '',
    incident: '',
    priority: '',
    assigneeUserId: '',
    fromDate: '',
    toDate: '',
  });

  const [detailsModal, setDetailsModal] = useState({
    open: false,
    ticket: null,
    mode: null,
    loading: false,
    items: [],
  });

  const [actionModal, setActionModal] = useState({
    open: false,
    mode: null,
    ticket: null,
    assigneeUserId: '',
    newStatus: 'IN_PROGRESS',
    comment: '',
  });

  const typeNameMap = useMemo(() => {
    return incidentTypes.reduce((acc, item) => {
      acc[item.code] = item.name;
      return acc;
    }, {});
  }, [incidentTypes]);

  const incidentNameMap = useMemo(() => {
    return incidentTypes.reduce((acc, typeItem) => {
      (typeItem.incidents || []).forEach((incidentItem) => {
        acc[`${typeItem.code}::${incidentItem.code}`] = incidentItem.name;
      });
      return acc;
    }, {});
  }, [incidentTypes]);

  const typeLabel = useCallback((type) => typeNameMap[type] || type, [typeNameMap]);
  const incidentLabel = useCallback((type, incident) => incidentNameMap[`${type}::${incident}`] || incident || '--', [incidentNameMap]);

  const adminIncidentOptions = useMemo(() => {
    if (adminFilters.type) {
      const selectedType = incidentTypes.find((item) => item.code === adminFilters.type);
      return (selectedType?.incidents || []).map((incident) => ({
        value: incident.code,
        label: incident.name,
      }));
    }

    return incidentTypes.flatMap((typeItem) => (typeItem.incidents || []).map((incident) => ({
      value: `${typeItem.code}::${incident.code}`,
      label: `${typeItem.name} - ${incident.name}`,
    })));
  }, [adminFilters.type, incidentTypes]);

  const buildListParams = useCallback((page = 1, limit = PAGE_SIZE) => {
    const params = { page, limit };

    if (!isAdmin) return params;

    if (adminFilters.status) params.status = adminFilters.status;
    if (adminFilters.type) params.type = adminFilters.type;
    if (adminFilters.incident) {
      if (adminFilters.type) {
        params.incident = adminFilters.incident;
      } else {
        const [typeCode, incidentCode] = adminFilters.incident.split('::');
        if (typeCode) params.type = typeCode;
        if (incidentCode) params.incident = incidentCode;
      }
    }
    if (adminFilters.priority) params.priority = adminFilters.priority;
    if (adminFilters.assigneeUserId) params.assigneeUserId = Number(adminFilters.assigneeUserId);
    if (adminFilters.fromDate) params.fromDate = adminFilters.fromDate;
    if (adminFilters.toDate) params.toDate = adminFilters.toDate;

    return params;
  }, [adminFilters, isAdmin]);

  const fetchCatalogs = useCallback(async () => {
    try {
      const response = await ticketsApi.listCatalogs();
      const data = resolveApiData(response);
      setIncidentTypes(data.incidentTypes || []);
    } catch {
      setIncidentTypes([]);
    }
  }, []);

  const fetchAssignees = useCallback(async () => {
    if (!isAdmin) {
      setAssigneeOptions([]);
      return;
    }

    try {
      const response = await usersApi.listOptions({ rol: ROLE_NAME.SERVICE_DESK, estado: 'ACTIVE' });
      const data = resolveApiData(response);
      setAssigneeOptions(data.options || []);
    } catch {
      setAssigneeOptions([]);
    }
  }, [isAdmin]);

  const fetchTickets = useCallback(async (page = 1) => {
    setLoadingList(true);
    setError('');
    try {
      const params = buildListParams(page);
      const response = isAdmin ? await ticketsApi.listAdmin(params) : await ticketsApi.listMine(params);
      const data = resolveApiData(response);
      setTickets(data.tickets || []);
      setMeta(data.meta || { total: 0, page, limit: PAGE_SIZE });
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo cargar tickets.'));
    } finally {
      setLoadingList(false);
    }
  }, [buildListParams, isAdmin]);

  useEffect(() => {
    fetchCatalogs();
    fetchAssignees();
    fetchTickets(1);
  }, [fetchCatalogs, fetchAssignees, fetchTickets]);

  const totalPages = useMemo(() => {
    const total = meta.total || 0;
    const limit = meta.limit || PAGE_SIZE;
    return Math.max(1, Math.ceil(total / limit));
  }, [meta]);

  const currentPage = meta.page || 1;

  const openDetailsModal = async (ticket, mode) => {
    setDetailsModal({
      open: true,
      ticket,
      mode,
      loading: true,
      items: [],
    });

    try {
      const response = mode === 'comments'
        ? await ticketsApi.listComments(ticket.id)
        : await ticketsApi.listHistory(ticket.id);

      const data = resolveApiData(response);
      setDetailsModal((prev) => ({
        ...prev,
        loading: false,
        items: mode === 'comments' ? (data.comments || []) : (data.history || []),
      }));
    } catch (err) {
      setDetailsModal((prev) => ({ ...prev, loading: false, items: [] }));
      setError(getErrorMessage(err, 'No se pudo obtener la informacion.'));
    }
  };

  const closeDetailsModal = () => {
    setDetailsModal({
      open: false,
      ticket: null,
      mode: null,
      loading: false,
      items: [],
    });
  };

  const openActionModal = (ticket, mode) => {
    const allowedStatusOptions = getAllowedStatusOptions(ticket.status).filter(
      (item) => item.value === 'RESOLVED',
    );

    const nextStatus =
      mode === 'status'
        ? allowedStatusOptions[0]?.value ?? 'RESOLVED'
        : 'IN_PROGRESS';

    setActionModal({
      open: true,
      mode,
      ticket,
      assigneeUserId: '',
      newStatus: nextStatus,
      comment: '',
    });
  };

  const closeActionModal = () => {
    setActionModal({
      open: false,
      mode: null,
      ticket: null,
      assigneeUserId: '',
      newStatus: 'IN_PROGRESS',
      comment: '',
    });
  };

  const handleActionConfirm = async () => {
    if (!actionModal.ticket || !actionModal.mode) return;

    const comment = actionModal.comment.trim();
    if (!comment || comment.length < 3) {
      setError('Debes escribir un comentario de al menos 3 caracteres.');
      return;
    }

    if (actionModal.mode === 'assign' && !actionModal.assigneeUserId) {
      setError('Selecciona un responsable Service Desk.');
      return;
    }

    setError('');
    setFeedback('');
    try {
      if (actionModal.mode === 'assign') {
        await ticketsApi.assign(actionModal.ticket.id, {
          assigneeUserId: Number(actionModal.assigneeUserId),
          comment,
        });
        setFeedback('Ticket asignado correctamente.');
      }

      if (actionModal.mode === 'status') {
        await ticketsApi.changeStatus(actionModal.ticket.id, {
          newStatus: actionModal.newStatus,
          comment,
        });
        setFeedback('Estado actualizado correctamente.');
      }

      if (actionModal.mode === 'close') {
        await ticketsApi.close(actionModal.ticket.id, { comment });
        setFeedback('Ticket cerrado correctamente.');
      }

      if (actionModal.mode === 'comment') {
        await ticketsApi.addComment(actionModal.ticket.id, { comment });
        setFeedback('Comentario agregado correctamente.');
      }

      closeActionModal();
      await fetchTickets(currentPage);
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo completar la accion.'));
    }
  };

  const canAssign = (ticket) => isAdmin && ticket.status === 'OPEN' && !ticket.assignedTo;
  const canUpdateStatus = (ticket) => {
    const canEdit = isAdmin || ticket.assignedTo?.id === user?.id;
    if (!canEdit) return false;

    return ticket.status === 'IN_PROGRESS';
  };

  const canClose = (ticket) => {
    const canEdit = isAdmin || ticket.assignedTo?.id === user?.id;
    return canEdit && getAllowedStatusOptions(ticket.status).some((item) => item.value === 'CLOSED');
  };
  const canComment = (ticket) => ticket.status !== 'CLOSED';

  const priorityClassName = (priority) => {
    if (priority === 'HIGH') return 'tickets-priority tickets-priority-high';
    if (priority === 'MEDIUM') return 'tickets-priority tickets-priority-medium';
    return 'tickets-priority tickets-priority-low';
  };

  const columns = [
    { key: 'ticketNumber', label: 'Ticket', render: (row) => row.ticketNumber || '--' },
    { key: 'title', label: 'Titulo', render: (row) => row.title },
    { key: 'type', label: 'Tipo', render: (row) => typeLabel(row.type) },
    { key: 'incident', label: 'Incidente', render: (row) => incidentLabel(row.type, row.incident) },
    ...(canSeePriority
      ? [
          {
            key: 'priority',
            label: 'Prioridad',
            render: (row) => <span className={priorityClassName(row.priority)}>{priorityLabel(row.priority)}</span>,
          },
        ]
      : []),
    {
      key: 'status',
      label: 'Estado',
      render: (row) => <span className={`tickets-status ${getStatusClassName(row.status)}`}>{statusLabel(row.status)}</span>,
    },
    { key: 'assignedTo', label: 'Responsable', render: (row) => row.assignedTo?.username || '--' },
    { key: 'createdAt', label: 'Creado', render: (row) => dateTimeLabel(row.createdAt) },
    {
      key: 'actions',
      label: 'Acciones',
      render: (row) => (
        <div className="table-actions tickets-table-actions">
          {canComment(row) ? <Button size="sm" onClick={() => openActionModal(row, 'comment')}>Comentar</Button> : null}
          <Button size="sm" variant="secondary" onClick={() => openDetailsModal(row, 'comments')}>Comentarios</Button>
          <Button size="sm" variant="secondary" onClick={() => openDetailsModal(row, 'history')}>Historial</Button>
          {canAssign(row) ? <Button size="sm" variant="success" onClick={() => openActionModal(row, 'assign')}>Asignar</Button> : null}
          {canUpdateStatus(row) ? <Button size="sm" variant="warning" onClick={() => openActionModal(row, 'status')}>Resolver</Button> : null}
          {canClose(row) ? <Button size="sm" variant="danger" onClick={() => openActionModal(row, 'close')}>Cerrar</Button> : null}
        </div>
      ),
    },
  ];

  const actionTitle = {
    assign: 'Asignar ticket',
    status: 'Cambiar estado',
    close: 'Cerrar ticket',
    comment: 'Agregar comentario',
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Gestionar Tickets</h1>
          <p>Vista operativa de tickets con acciones directas desde la tabla.</p>
        </div>
        <Button variant="secondary" onClick={() => fetchTickets(currentPage)}>Recargar</Button>
      </div>

      {error ? <Alert type="error">{error}</Alert> : null}
      {feedback ? <Alert type="success">{feedback}</Alert> : null}

      {isAdmin ? (
        <div className="logs-filters tickets-filters-wide">
          <div className="logs-filters-row">
            <div className="filter-group">
              <label htmlFor="statusFilter">Estado</label>
              <select
                id="statusFilter"
                className="filter-input"
                value={adminFilters.status}
                onChange={(event) => setAdminFilters((prev) => ({ ...prev, status: event.target.value }))}
              >
                <option value="">Todos</option>
                {STATUS_OPTIONS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="typeFilter">Tipo</label>
              <select
                id="typeFilter"
                className="filter-input"
                value={adminFilters.type}
                onChange={(event) => setAdminFilters((prev) => ({ ...prev, type: event.target.value, incident: '' }))}
              >
                <option value="">Todos</option>
                {incidentTypes.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="incidentFilter">Incidente</label>
              <select
                id="incidentFilter"
                className="filter-input"
                value={adminFilters.incident}
                onChange={(event) => setAdminFilters((prev) => ({ ...prev, incident: event.target.value }))}
              >
                <option value="">Todos</option>
                {adminIncidentOptions.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="priorityFilter">Prioridad</label>
              <select
                id="priorityFilter"
                className="filter-input"
                value={adminFilters.priority}
                onChange={(event) => setAdminFilters((prev) => ({ ...prev, priority: event.target.value }))}
              >
                <option value="">Todas</option>
                {PRIORITY_OPTIONS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="assigneeFilter">Responsable</label>
              <select
                id="assigneeFilter"
                className="filter-input"
                value={adminFilters.assigneeUserId}
                onChange={(event) => setAdminFilters((prev) => ({ ...prev, assigneeUserId: event.target.value }))}
              >
                <option value="">Todos</option>
                {assigneeOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="fromDate">Desde</label>
              <input
                id="fromDate"
                type="date"
                className="filter-input"
                value={adminFilters.fromDate}
                onChange={(event) => setAdminFilters((prev) => ({ ...prev, fromDate: event.target.value }))}
              />
            </div>

            <div className="filter-group">
              <label htmlFor="toDate">Hasta</label>
              <input
                id="toDate"
                type="date"
                className="filter-input"
                value={adminFilters.toDate}
                onChange={(event) => setAdminFilters((prev) => ({ ...prev, toDate: event.target.value }))}
              />
            </div>
          </div>

          <div className="logs-filters-actions">
            <Button variant="secondary" onClick={() => fetchTickets(1)}>Aplicar filtros</Button>
            <Button
              variant="secondary"
              onClick={() => {
                setAdminFilters({
                  status: '',
                  type: '',
                  incident: '',
                  priority: '',
                  assigneeUserId: '',
                  fromDate: '',
                  toDate: '',
                });
                setTimeout(() => fetchTickets(1), 0);
              }}
            >
              Limpiar
            </Button>
          </div>
        </div>
      ) : null}

      <div className="tickets-table-shell">
        {loadingList ? <Loading message="Cargando tickets..." /> : <DataTable columns={columns} data={tickets} emptyMessage="No hay tickets para mostrar" />}
      </div>

      <div className="tickets-pagination">
        <Button
          size="sm"
          variant="secondary"
          onClick={() => fetchTickets(Math.max(1, currentPage - 1))}
          disabled={currentPage <= 1 || loadingList}
        >
          Anterior
        </Button>
        <span>Pagina {currentPage} de {totalPages}</span>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => fetchTickets(Math.min(totalPages, currentPage + 1))}
          disabled={currentPage >= totalPages || loadingList}
        >
          Siguiente
        </Button>
      </div>

      {detailsModal.open ? (
        <Modal
          title={detailsModal.mode === 'comments' ? `Comentarios - ${detailsModal.ticket?.ticketNumber || ''}` : `Historial - ${detailsModal.ticket?.ticketNumber || ''}`}
          onCancel={closeDetailsModal}
          onConfirm={closeDetailsModal}
          confirmText="Cerrar"
        >
          {detailsModal.loading ? <Loading message="Cargando informacion..." /> : null}

          {!detailsModal.loading && detailsModal.items.length === 0 ? (
            <p className="tickets-empty">Sin registros para mostrar.</p>
          ) : null}

          {!detailsModal.loading && detailsModal.mode === 'comments' ? (
            <div className="tickets-modal-list">
              {detailsModal.items.map((item) => (
                <article key={item.id} className="tickets-modal-item">
                  <header>
                    <strong>{item.author?.username || 'Usuario'}</strong>
                    <span>{dateTimeLabel(item.createdAt)}</span>
                  </header>
                  <p>{item.comment}</p>
                </article>
              ))}
            </div>
          ) : null}

          {!detailsModal.loading && detailsModal.mode === 'history' ? (
            <div className="tickets-modal-list">
              {detailsModal.items.map((item) => (
                <article key={item.id} className="tickets-modal-item">
                  <header>
                    <strong>{item.eventType}</strong>
                    <span>{dateTimeLabel(item.createdAt)}</span>
                  </header>
                  <p>
                    {item.fromStatus ? `De ${statusLabel(item.fromStatus)} ` : ''}
                    {item.toStatus ? `a ${statusLabel(item.toStatus)}.` : ''}
                  </p>
                  {item.performedBy?.username ? <small>Por: {item.performedBy.username}</small> : null}
                </article>
              ))}
            </div>
          ) : null}
        </Modal>
      ) : null}

      {actionModal.open ? (
        <Modal
          title={`${actionTitle[actionModal.mode] || 'Accion'} - ${actionModal.ticket?.ticketNumber || ''}`}
          onCancel={closeActionModal}
          onConfirm={handleActionConfirm}
          confirmText="Guardar"
          confirmVariant={actionModal.mode === 'close' ? 'danger' : 'primary'}
        >
          {actionModal.mode === 'assign' ? (
            <div className="form-group">
              <label htmlFor="modalAssignee">Responsable Service Desk</label>
              <select
                id="modalAssignee"
                value={actionModal.assigneeUserId}
                onChange={(event) => setActionModal((prev) => ({ ...prev, assigneeUserId: event.target.value }))}
              >
                <option value="">Seleccionar</option>
                {assigneeOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </div>
          ) : null}

          {actionModal.mode === 'status' ? (
            <div className="form-group">
              <label htmlFor="modalStatus">Estado nuevo</label>
              <select
                id="modalStatus"
                value={actionModal.newStatus}
                onChange={(event) => setActionModal((prev) => ({ ...prev, newStatus: event.target.value }))}
              >
                {getAllowedStatusOptions(actionModal.ticket?.status)
                  .filter((option) => option.value === 'RESOLVED')
                  .map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
              </select>
            </div>
          ) : null}

          <div className="form-group">
            <label htmlFor="modalComment">Comentario</label>
            <textarea
              id="modalComment"
              className="tickets-modal-textarea"
              value={actionModal.comment}
              onChange={(event) => setActionModal((prev) => ({ ...prev, comment: event.target.value }))}
              placeholder="Escribe aqui el comentario..."
            />
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
