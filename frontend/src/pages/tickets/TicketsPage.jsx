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
import '../../styles/pages.css';
import './TicketsPage.css';

const PAGE_SIZE = 10;

const STATUS_OPTIONS = [
  { value: 'OPEN', label: 'Abierto' },
  { value: 'IN_PROGRESS', label: 'En proceso' },
  { value: 'RESOLVED', label: 'Resuelto' },
  { value: 'CLOSED', label: 'Cerrado' },
];

const PRIORITY_OPTIONS = [
  { value: 'LOW', label: 'Baja' },
  { value: 'MEDIUM', label: 'Media' },
  { value: 'HIGH', label: 'Alta' },
];

function resolveApiData(response) {
  return response?.data?.data ?? response?.data ?? {};
}

function getErrorMessage(error, fallback = 'Ocurrio un error inesperado.') {
  const statusCode = error?.response?.status || error?.response?.data?.statusCode;
  const responseMessage = error?.response?.data?.message;

  if (statusCode === 401) return 'Tu sesion expiro. Inicia sesion nuevamente.';
  if (statusCode === 403) return 'No tienes permisos para esta accion.';
  if (statusCode === 404) return 'No se encontro el recurso solicitado.';
  if (statusCode === 502) {
    return 'Servicio de tickets temporalmente no disponible. Intenta nuevamente en unos segundos.';
  }

  if (Array.isArray(responseMessage)) {
    return responseMessage.join(', ');
  }

  return responseMessage || error?.message || fallback;
}

function statusLabel(status) {
  return STATUS_OPTIONS.find((item) => item.value === status)?.label || status;
}

function priorityLabel(priority) {
  return PRIORITY_OPTIONS.find((item) => item.value === priority)?.label || priority;
}

function dateTimeLabel(value) {
  if (!value) return '--';
  return new Date(value).toLocaleString('es-GT');
}

function getStatusClassName(status) {
  if (status === 'OPEN') return 'tickets-status-open';
  if (status === 'IN_PROGRESS') return 'tickets-status-progress';
  if (status === 'RESOLVED') return 'tickets-status-resolved';
  if (status === 'CLOSED') return 'tickets-status-closed';
  return 'tickets-status-open';
}

export default function TicketsPage() {
  const { user } = useAuth();
  const isAdmin = user?.rol === ROLE_NAME.ADMIN;
  const isServiceDesk = user?.rol === ROLE_NAME.SERVICE_DESK;
  const canCreateTickets = !isAdmin && !isServiceDesk;

  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [tickets, setTickets] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: PAGE_SIZE });
  const [selectedTicketId, setSelectedTicketId] = useState(null);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [comments, setComments] = useState([]);
  const [history, setHistory] = useState([]);
  const [assigneeOptions, setAssigneeOptions] = useState([]);
  const [incidentTypes, setIncidentTypes] = useState([]);

  const [createForm, setCreateForm] = useState({
    title: '',
    description: '',
    type: '',
    incident: '',
  });

  const [assignForm, setAssignForm] = useState({
    assigneeUserId: '',
  });

  const [statusForm, setStatusForm] = useState({
    newStatus: 'IN_PROGRESS',
  });

  const [adminFilters, setAdminFilters] = useState({
    status: '',
    type: '',
    incident: '',
    priority: '',
    assigneeUserId: '',
    fromDate: '',
    toDate: '',
  });

  const [modalState, setModalState] = useState({
    open: false,
    action: null,
  });
  const [modalComment, setModalComment] = useState('');

  const canAssign = Boolean(
    isAdmin
      && selectedTicket
      && selectedTicket.status === 'OPEN'
      && !selectedTicket.assignedTo,
  );

  const canUpdateStatus = Boolean(
    selectedTicket
      && selectedTicket.status !== 'CLOSED'
      && (isAdmin || selectedTicket.assignedTo?.id === user?.id),
  );

  const canClose = Boolean(
    selectedTicket
      && selectedTicket.status !== 'CLOSED'
      && (isAdmin || selectedTicket.assignedTo?.id === user?.id),
  );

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

  const selectedCreateTypeConfig = useMemo(() => {
    return incidentTypes.find((item) => item.code === createForm.type) || null;
  }, [createForm.type, incidentTypes]);

  const createIncidents = useMemo(() => {
    return selectedCreateTypeConfig?.incidents || [];
  }, [selectedCreateTypeConfig]);

  const selectedCreateIncidentConfig = useMemo(() => {
    return createIncidents.find((item) => item.code === createForm.incident) || null;
  }, [createIncidents, createForm.incident]);

  const typeLabel = useCallback((type) => {
    return typeNameMap[type] || type;
  }, [typeNameMap]);

  const incidentLabel = useCallback((type, incident) => {
    return incidentNameMap[`${type}::${incident}`] || incident || '--';
  }, [incidentNameMap]);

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
      code: incident.code,
      typeCode: typeItem.code,
      label: `${typeItem.name} - ${incident.name}`,
    })));
  }, [adminFilters.type, incidentTypes]);

  const buildListParams = useCallback((page = 1, limit = PAGE_SIZE) => {
    const params = { page, limit };

    if (!isAdmin) {
      return params;
    }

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
      const nextTypes = data.incidentTypes || [];
      setIncidentTypes(nextTypes);

      if (!nextTypes.length) {
        return;
      }

      setCreateForm((prev) => {
        const hasType = nextTypes.some((item) => item.code === prev.type);
        const fallbackType = nextTypes[0];
        const nextType = hasType ? nextTypes.find((item) => item.code === prev.type) : fallbackType;
        const incidents = nextType?.incidents || [];
        const hasIncident = incidents.some((item) => item.code === prev.incident);
        const defaultIncident = incidents[0]?.code || '';

        return {
          ...prev,
          type: nextType?.code || '',
          incident: hasIncident ? prev.incident : defaultIncident,
        };
      });
    } catch {
      setIncidentTypes([]);
    }
  }, []);

  const fetchAssignees = useCallback(async () => {
    if (!isAdmin) {
      return;
    }

    try {
      const response = await usersApi.listOptions({
        rol: ROLE_NAME.SERVICE_DESK,
        estado: 'ACTIVE',
      });
      const data = resolveApiData(response);
      setAssigneeOptions(data.options || []);
    } catch {
      setAssigneeOptions([]);
    }
  }, [isAdmin]);

  const fetchTicketDetail = useCallback(async (ticketId) => {
    if (!ticketId) {
      setSelectedTicket(null);
      setComments([]);
      setHistory([]);
      return;
    }

    setLoadingDetail(true);

    try {
      const [ticketResponse, commentsResponse, historyResponse] = await Promise.all([
        ticketsApi.getOne(ticketId),
        ticketsApi.listComments(ticketId),
        ticketsApi.listHistory(ticketId),
      ]);

      const ticketData = resolveApiData(ticketResponse);
      const commentsData = resolveApiData(commentsResponse);
      const historyData = resolveApiData(historyResponse);

      setSelectedTicket(ticketData.ticket || null);
      setComments(commentsData.comments || []);
      setHistory(historyData.history || []);
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo obtener el detalle del ticket.'));
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  const fetchTickets = useCallback(async (page = 1) => {
    setLoadingList(true);
    setError('');

    try {
      const params = buildListParams(page);
      const response = isAdmin
        ? await ticketsApi.listAdmin(params)
        : await ticketsApi.listMine(params);

      const data = resolveApiData(response);
      const nextTickets = data.tickets || [];

      setTickets(nextTickets);
      setMeta(data.meta || { total: 0, page, limit: PAGE_SIZE });

      if (nextTickets.length === 0) {
        setSelectedTicketId(null);
        setSelectedTicket(null);
        setComments([]);
        setHistory([]);
        return;
      }

      if (!selectedTicketId || !nextTickets.some((item) => item.id === selectedTicketId)) {
        setSelectedTicketId(nextTickets[0].id);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo cargar tickets.'));
    } finally {
      setLoadingList(false);
    }
  }, [buildListParams, isAdmin, selectedTicketId]);

  useEffect(() => {
    fetchCatalogs();
    fetchTickets(1);
    fetchAssignees();
  }, [fetchCatalogs, fetchTickets, fetchAssignees]);

  useEffect(() => {
    fetchTicketDetail(selectedTicketId);
  }, [selectedTicketId, fetchTicketDetail]);

  const totalPages = useMemo(() => {
    const total = meta.total || 0;
    const limit = meta.limit || PAGE_SIZE;
    return Math.max(1, Math.ceil(total / limit));
  }, [meta]);

  const currentPage = meta.page || 1;

  const resetMessages = () => {
    setError('');
    setFeedback('');
  };

  const closeModal = () => {
    setModalState({ open: false, action: null });
    setModalComment('');
  };

  const openCommentModal = (action) => {
    setModalState({ open: true, action });
    setModalComment('');
  };

  const handleCreateTicket = async (event) => {
    event.preventDefault();
    resetMessages();
    setSubmitting(true);

    try {
      const response = await ticketsApi.create({
        title: createForm.title.trim(),
        description: createForm.description.trim(),
        type: createForm.type,
        incident: createForm.incident,
      });

      const data = resolveApiData(response);

      setFeedback('Ticket creado correctamente.');
      const defaultIncident = selectedCreateTypeConfig?.incidents?.[0]?.code || '';
      setCreateForm((prev) => ({
        ...prev,
        title: '',
        description: '',
        incident: prev.incident || defaultIncident,
      }));

      await fetchTickets(1);

      if (data.ticket?.id) {
        setSelectedTicketId(data.ticket.id);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo crear el ticket.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleModalConfirm = async () => {
    if (!selectedTicket || !modalState.action) {
      closeModal();
      return;
    }

    const comment = modalComment.trim();

    if (!comment) {
      setError('Debes escribir un comentario.');
      return;
    }

    if (comment.length < 3) {
      setError('El comentario debe tener al menos 3 caracteres.');
      return;
    }

    resetMessages();
    setSubmitting(true);

    try {
      if (modalState.action === 'assign') {
        if (!assignForm.assigneeUserId) {
          setError('Selecciona un responsable antes de asignar.');
          setSubmitting(false);
          return;
        }

        await ticketsApi.assign(selectedTicket.id, {
          assigneeUserId: Number(assignForm.assigneeUserId),
          comment,
        });
        setAssignForm({ assigneeUserId: '' });
        setFeedback('Ticket asignado correctamente.');
      }

      if (modalState.action === 'status') {
        await ticketsApi.changeStatus(selectedTicket.id, {
          newStatus: statusForm.newStatus,
          comment,
        });
        setFeedback('Estado actualizado correctamente.');
      }

      if (modalState.action === 'close') {
        await ticketsApi.close(selectedTicket.id, {
          comment,
        });
        setFeedback('Ticket cerrado correctamente.');
      }

      if (modalState.action === 'comment') {
        await ticketsApi.addComment(selectedTicket.id, {
          comment,
        });
        setFeedback('Comentario agregado correctamente.');
      }

      closeModal();
      await fetchTickets(currentPage);
      await fetchTicketDetail(selectedTicket.id);
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo completar la operacion.'));
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      key: 'ticketNumber',
      label: 'Ticket',
      render: (row) => row.ticketNumber || '--',
    },
    {
      key: 'title',
      label: 'Titulo',
      render: (row) => row.title,
    },
    {
      key: 'type',
      label: 'Tipo',
      render: (row) => typeLabel(row.type),
    },
    {
      key: 'priority',
      label: 'Prioridad',
      render: (row) => priorityLabel(row.priority),
    },
    {
      key: 'incident',
      label: 'Incidente',
      render: (row) => incidentLabel(row.type, row.incident),
    },
    {
      key: 'status',
      label: 'Estado',
      render: (row) => (
        <span className={`tickets-status ${getStatusClassName(row.status)}`}>
          {statusLabel(row.status)}
        </span>
      ),
    },
    {
      key: 'assignedTo',
      label: 'Responsable',
      render: (row) => row.assignedTo?.username || '--',
    },
    {
      key: 'actions',
      label: 'Acciones',
      width: '110px',
      render: (row) => (
        <Button
          size="sm"
          variant={selectedTicketId === row.id ? 'primary' : 'secondary'}
          onClick={() => setSelectedTicketId(row.id)}
        >
          Abrir
        </Button>
      ),
    },
  ];

  const modalTitleMap = {
    assign: 'Comentario de asignacion',
    status: 'Comentario de cambio de estado',
    close: 'Comentario de cierre',
    comment: 'Nuevo comentario',
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Tickets</h1>
          <p>Gestion centralizada de incidencias, seguimiento y comentarios.</p>
        </div>
        <Button variant="secondary" onClick={() => fetchTickets(currentPage)}>
          Recargar
        </Button>
      </div>

      {error ? <Alert type="error">{error}</Alert> : null}
      {feedback ? <Alert type="success">{feedback}</Alert> : null}

      <div className="tickets-layout">
        <section className="tickets-panel tickets-panel-list">
          <div className="tickets-block">
            {canCreateTickets ? (
              <form className="page-form tickets-form" onSubmit={handleCreateTicket}>
                <h3>Crear ticket</h3>
                <div className="form-group">
                  <label htmlFor="ticketTitle">Titulo</label>
                  <input
                    id="ticketTitle"
                    value={createForm.title}
                    onChange={(event) => setCreateForm((prev) => ({ ...prev, title: event.target.value }))}
                    required
                    maxLength={160}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="ticketDescription">Descripcion</label>
                  <textarea
                    id="ticketDescription"
                    value={createForm.description}
                    onChange={(event) => setCreateForm((prev) => ({ ...prev, description: event.target.value }))}
                    required
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="ticketType">Tipo</label>
                    <select
                      id="ticketType"
                      value={createForm.type}
                      onChange={(event) => {
                        const nextType = incidentTypes.find((item) => item.code === event.target.value);
                        setCreateForm((prev) => ({
                          ...prev,
                          type: event.target.value,
                          incident: nextType?.incidents?.[0]?.code || '',
                        }));
                      }}
                    >
                      {incidentTypes.map((item) => (
                        <option key={item.code} value={item.code}>{item.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label htmlFor="ticketIncident">Incidente</label>
                    <select
                      id="ticketIncident"
                      value={createForm.incident}
                      onChange={(event) => setCreateForm((prev) => ({ ...prev, incident: event.target.value }))}
                    >
                      {createIncidents.map((incident) => (
                        <option key={incident.code} value={incident.code}>{incident.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="ticketPriority">Prioridad asociada</label>
                  <input
                    id="ticketPriority"
                    value={priorityLabel(selectedCreateIncidentConfig?.priority || '--')}
                    readOnly
                  />
                </div>

                <div className="form-actions">
                  <Button type="submit" disabled={submitting}>Crear ticket</Button>
                </div>
              </form>
            ) : (
              <Alert type="info">
                Tu rol no puede crear tickets. Puedes gestionar tickets asignados y seguimiento desde esta vista.
              </Alert>
            )}
          </div>

          {isAdmin ? (
            <div className="logs-filters tickets-filters-box">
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
                    {STATUS_OPTIONS.map((item) => (
                      <option key={item.value} value={item.value}>{item.label}</option>
                    ))}
                  </select>
                </div>

                <div className="filter-group">
                  <label htmlFor="typeFilter">Tipo</label>
                  <select
                    id="typeFilter"
                    className="filter-input"
                    value={adminFilters.type}
                    onChange={(event) => {
                      const nextType = event.target.value;
                      setAdminFilters((prev) => ({
                        ...prev,
                        type: nextType,
                        incident: '',
                      }));
                    }}
                  >
                    <option value="">Todos</option>
                    {incidentTypes.map((item) => (
                      <option key={item.code} value={item.code}>{item.name}</option>
                    ))}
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
                    {adminIncidentOptions.map((item) => (
                      <option key={item.value} value={item.value}>{item.label}</option>
                    ))}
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
                    {PRIORITY_OPTIONS.map((item) => (
                      <option key={item.value} value={item.value}>{item.label}</option>
                    ))}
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
                    {assigneeOptions.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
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

          <div className="tickets-block">
            <div className="tickets-table-wrap">
              {loadingList ? (
                <Loading message="Cargando tickets..." />
              ) : (
                <DataTable columns={columns} data={tickets} emptyMessage="No hay tickets para mostrar" />
              )}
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
          </div>
        </section>

        <section className="tickets-panel tickets-panel-detail">
          {loadingDetail ? <Loading message="Cargando detalle..." /> : null}

          {!loadingDetail && !selectedTicket ? (
            <Alert type="info">Selecciona un ticket para ver su detalle.</Alert>
          ) : null}

          {!loadingDetail && selectedTicket ? (
            <>
              <div className="tickets-detail-head">
                <h3>{selectedTicket.ticketNumber}</h3>
                <span className={`tickets-status ${getStatusClassName(selectedTicket.status)}`}>
                  {statusLabel(selectedTicket.status)}
                </span>
              </div>

              <div className="tickets-detail-body">
                <div className="tickets-detail-main">
                  <p className="tickets-title">{selectedTicket.title}</p>
                  <p>{selectedTicket.description}</p>
                </div>
                <div className="tickets-detail-grid">
                  <div><strong>Tipo:</strong> {typeLabel(selectedTicket.type)}</div>
                  <div><strong>Incidente:</strong> {incidentLabel(selectedTicket.type, selectedTicket.incident)}</div>
                  <div><strong>Prioridad:</strong> {priorityLabel(selectedTicket.priority)}</div>
                  <div><strong>Creador:</strong> {selectedTicket.createdBy?.username || '--'}</div>
                  <div><strong>Responsable:</strong> {selectedTicket.assignedTo?.username || '--'}</div>
                  <div><strong>Creado:</strong> {dateTimeLabel(selectedTicket.createdAt)}</div>
                  <div><strong>Cerrado:</strong> {dateTimeLabel(selectedTicket.closedAt)}</div>
                </div>
              </div>

              <div className="tickets-actions">
                {canAssign ? (
                  <div className="tickets-action-card">
                    <h4>Asignar ticket</h4>
                    <div className="form-group">
                      <label htmlFor="assigneeSelect">Responsable Service Desk</label>
                      <select
                        id="assigneeSelect"
                        value={assignForm.assigneeUserId}
                        onChange={(event) => setAssignForm({ assigneeUserId: event.target.value })}
                        required
                      >
                        <option value="">Seleccionar</option>
                        {assigneeOptions.map((option) => (
                          <option key={option.value} value={option.value}>{option.label}</option>
                        ))}
                      </select>
                    </div>
                    <Button type="button" disabled={submitting} onClick={() => openCommentModal('assign')}>
                      Asignar
                    </Button>
                  </div>
                ) : null}

                {canUpdateStatus ? (
                  <div className="tickets-action-card">
                    <h4>Cambiar estado</h4>
                    <div className="form-group">
                      <label htmlFor="newStatus">Estado</label>
                      <select
                        id="newStatus"
                        value={statusForm.newStatus}
                        onChange={(event) => setStatusForm({ newStatus: event.target.value })}
                        required
                      >
                        {STATUS_OPTIONS.map((item) => (
                          <option key={item.value} value={item.value}>{item.label}</option>
                        ))}
                      </select>
                    </div>
                    <Button type="button" disabled={submitting} onClick={() => openCommentModal('status')}>
                      Actualizar
                    </Button>
                  </div>
                ) : null}

                {canClose ? (
                  <div className="tickets-action-card">
                    <h4>Cerrar ticket</h4>
                    <p className="tickets-empty">El comentario de cierre se solicitara en un modal.</p>
                    <Button type="button" variant="danger" disabled={submitting} onClick={() => openCommentModal('close')}>
                      Cerrar
                    </Button>
                  </div>
                ) : null}
              </div>

              <div className="tickets-stream-grid">
                <div className="tickets-stream-card">
                  <h4>Comentarios</h4>
                  {selectedTicket.status !== 'CLOSED' ? (
                    <Button type="button" size="sm" disabled={submitting} onClick={() => openCommentModal('comment')}>
                      Nuevo comentario
                    </Button>
                  ) : (
                    <Alert type="warning">El ticket esta cerrado. No se pueden agregar comentarios.</Alert>
                  )}

                  <div className="tickets-stream-list">
                    {comments.length === 0 ? (
                      <p className="tickets-empty">Sin comentarios.</p>
                    ) : (
                      comments.map((item) => (
                        <article key={item.id} className="tickets-stream-item">
                          <header>
                            <strong>{item.author?.username || 'Usuario'}</strong>
                            <span>{dateTimeLabel(item.createdAt)}</span>
                          </header>
                          <p>{item.comment}</p>
                        </article>
                      ))
                    )}
                  </div>
                </div>

                <div className="tickets-stream-card">
                  <h4>Historial</h4>
                  <div className="tickets-stream-list">
                    {history.length === 0 ? (
                      <p className="tickets-empty">Sin historial.</p>
                    ) : (
                      history.map((item) => (
                        <article key={item.id} className="tickets-stream-item">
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
                      ))
                    )}
                  </div>
                </div>
              </div>
            </>
          ) : null}
        </section>
      </div>

      {modalState.open ? (
        <Modal
          title={modalTitleMap[modalState.action] || 'Comentario'}
          onCancel={closeModal}
          onConfirm={handleModalConfirm}
          confirmText="Guardar"
        >
          <div className="form-group tickets-modal-group">
            <label htmlFor="ticketsModalComment">Comentario</label>
            <textarea
              id="ticketsModalComment"
              className="tickets-modal-textarea"
              value={modalComment}
              onChange={(event) => setModalComment(event.target.value)}
              placeholder="Escribe aqui el comentario..."
            />
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
