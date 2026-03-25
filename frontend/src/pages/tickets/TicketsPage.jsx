import { useCallback, useEffect, useMemo, useState } from 'react';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import DataTable from '../../components/ui/DataTable';
import Loading from '../../components/ui/Loading';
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

const TYPE_OPTIONS = [
  { value: 'SUPPORT', label: 'Soporte tecnico' },
  { value: 'ORDER', label: 'Pedido' },
  { value: 'INVENTORY', label: 'Inventario' },
  { value: 'QUALITY', label: 'Calidad' },
  { value: 'MAINTENANCE', label: 'Mantenimiento' },
  { value: 'GENERAL_QUERY', label: 'Consulta general' },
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

function typeLabel(type) {
  return TYPE_OPTIONS.find((item) => item.value === type)?.label || type;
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

  const [createForm, setCreateForm] = useState({
    title: '',
    description: '',
    type: 'SUPPORT',
    priority: 'MEDIUM',
  });

  const [assignForm, setAssignForm] = useState({
    assigneeUserId: '',
    comment: '',
  });

  const [statusForm, setStatusForm] = useState({
    newStatus: 'IN_PROGRESS',
    comment: '',
  });

  const [closeComment, setCloseComment] = useState('');
  const [commentForm, setCommentForm] = useState('');

  const [adminFilters, setAdminFilters] = useState({
    status: '',
    type: '',
    priority: '',
    assigneeUserId: '',
    fromDate: '',
    toDate: '',
  });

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

  const buildListParams = useCallback((page = 1, limit = PAGE_SIZE) => {
    const params = { page, limit };

    if (!isAdmin) {
      return params;
    }

    if (adminFilters.status) params.status = adminFilters.status;
    if (adminFilters.type) params.type = adminFilters.type;
    if (adminFilters.priority) params.priority = adminFilters.priority;
    if (adminFilters.assigneeUserId) params.assigneeUserId = Number(adminFilters.assigneeUserId);
    if (adminFilters.fromDate) params.fromDate = adminFilters.fromDate;
    if (adminFilters.toDate) params.toDate = adminFilters.toDate;

    return params;
  }, [adminFilters, isAdmin]);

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
    fetchTickets(1);
    fetchAssignees();
  }, [fetchTickets, fetchAssignees]);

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

  const handleCreateTicket = async (event) => {
    event.preventDefault();
    resetMessages();
    setSubmitting(true);

    try {
      const response = await ticketsApi.create({
        title: createForm.title.trim(),
        description: createForm.description.trim(),
        type: createForm.type,
        priority: createForm.priority,
      });

      const data = resolveApiData(response);

      setFeedback('Ticket creado correctamente.');
      setCreateForm({
        title: '',
        description: '',
        type: 'SUPPORT',
        priority: 'MEDIUM',
      });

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

  const handleAssignTicket = async (event) => {
    event.preventDefault();
    if (!selectedTicket) return;

    resetMessages();
    setSubmitting(true);

    try {
      await ticketsApi.assign(selectedTicket.id, {
        assigneeUserId: Number(assignForm.assigneeUserId),
        comment: assignForm.comment.trim(),
      });

      setFeedback('Ticket asignado correctamente.');
      setAssignForm({ assigneeUserId: '', comment: '' });
      await fetchTickets(currentPage);
      await fetchTicketDetail(selectedTicket.id);
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo asignar el ticket.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleChangeStatus = async (event) => {
    event.preventDefault();
    if (!selectedTicket) return;

    resetMessages();
    setSubmitting(true);

    try {
      await ticketsApi.changeStatus(selectedTicket.id, {
        newStatus: statusForm.newStatus,
        comment: statusForm.comment.trim(),
      });

      setFeedback('Estado actualizado correctamente.');
      setStatusForm((prev) => ({ ...prev, comment: '' }));
      await fetchTickets(currentPage);
      await fetchTicketDetail(selectedTicket.id);
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo actualizar estado.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseTicket = async (event) => {
    event.preventDefault();
    if (!selectedTicket) return;

    resetMessages();
    setSubmitting(true);

    try {
      await ticketsApi.close(selectedTicket.id, {
        comment: closeComment.trim(),
      });

      setFeedback('Ticket cerrado correctamente.');
      setCloseComment('');
      await fetchTickets(currentPage);
      await fetchTicketDetail(selectedTicket.id);
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo cerrar el ticket.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddComment = async (event) => {
    event.preventDefault();
    if (!selectedTicket) return;

    resetMessages();
    setSubmitting(true);

    try {
      await ticketsApi.addComment(selectedTicket.id, {
        comment: commentForm.trim(),
      });

      setFeedback('Comentario agregado correctamente.');
      setCommentForm('');
      await fetchTicketDetail(selectedTicket.id);
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo agregar comentario.'));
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
                  onChange={(event) => setCreateForm((prev) => ({ ...prev, type: event.target.value }))}
                >
                  {TYPE_OPTIONS.map((item) => (
                    <option key={item.value} value={item.value}>{item.label}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="ticketPriority">Prioridad</label>
                <select
                  id="ticketPriority"
                  value={createForm.priority}
                  onChange={(event) => setCreateForm((prev) => ({ ...prev, priority: event.target.value }))}
                >
                  {PRIORITY_OPTIONS.map((item) => (
                    <option key={item.value} value={item.value}>{item.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-actions">
              <Button type="submit" disabled={submitting}>Crear ticket</Button>
            </div>
          </form>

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
                    onChange={(event) => setAdminFilters((prev) => ({ ...prev, type: event.target.value }))}
                  >
                    <option value="">Todos</option>
                    {TYPE_OPTIONS.map((item) => (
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
                  <div><strong>Prioridad:</strong> {priorityLabel(selectedTicket.priority)}</div>
                  <div><strong>Creador:</strong> {selectedTicket.createdBy?.username || '--'}</div>
                  <div><strong>Responsable:</strong> {selectedTicket.assignedTo?.username || '--'}</div>
                  <div><strong>Creado:</strong> {dateTimeLabel(selectedTicket.createdAt)}</div>
                  <div><strong>Cerrado:</strong> {dateTimeLabel(selectedTicket.closedAt)}</div>
                </div>
              </div>

              <div className="tickets-actions">
                {canAssign ? (
                  <form className="tickets-action-card" onSubmit={handleAssignTicket}>
                    <h4>Asignar ticket</h4>
                    <div className="form-group">
                      <label htmlFor="assigneeSelect">Responsable Service Desk</label>
                      <select
                        id="assigneeSelect"
                        value={assignForm.assigneeUserId}
                        onChange={(event) => setAssignForm((prev) => ({ ...prev, assigneeUserId: event.target.value }))}
                        required
                      >
                        <option value="">Seleccionar</option>
                        {assigneeOptions.map((option) => (
                          <option key={option.value} value={option.value}>{option.label}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label htmlFor="assignComment">Comentario</label>
                      <textarea
                        id="assignComment"
                        value={assignForm.comment}
                        onChange={(event) => setAssignForm((prev) => ({ ...prev, comment: event.target.value }))}
                        required
                      />
                    </div>
                    <Button type="submit" disabled={submitting}>Asignar</Button>
                  </form>
                ) : null}

                {canUpdateStatus ? (
                  <form className="tickets-action-card" onSubmit={handleChangeStatus}>
                    <h4>Cambiar estado</h4>
                    <div className="form-group">
                      <label htmlFor="newStatus">Estado</label>
                      <select
                        id="newStatus"
                        value={statusForm.newStatus}
                        onChange={(event) => setStatusForm((prev) => ({ ...prev, newStatus: event.target.value }))}
                        required
                      >
                        {STATUS_OPTIONS.map((item) => (
                          <option key={item.value} value={item.value}>{item.label}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label htmlFor="statusComment">Comentario</label>
                      <textarea
                        id="statusComment"
                        value={statusForm.comment}
                        onChange={(event) => setStatusForm((prev) => ({ ...prev, comment: event.target.value }))}
                        required
                      />
                    </div>
                    <Button type="submit" disabled={submitting}>Actualizar</Button>
                  </form>
                ) : null}

                {canClose ? (
                  <form className="tickets-action-card" onSubmit={handleCloseTicket}>
                    <h4>Cerrar ticket</h4>
                    <div className="form-group">
                      <label htmlFor="closeComment">Comentario de cierre</label>
                      <textarea
                        id="closeComment"
                        value={closeComment}
                        onChange={(event) => setCloseComment(event.target.value)}
                        required
                      />
                    </div>
                    <Button type="submit" variant="danger" disabled={submitting}>Cerrar</Button>
                  </form>
                ) : null}
              </div>

              <div className="tickets-stream-grid">
                <div className="tickets-stream-card">
                  <h4>Comentarios</h4>
                  {selectedTicket.status !== 'CLOSED' ? (
                    <form onSubmit={handleAddComment} className="tickets-comment-form">
                      <textarea
                        value={commentForm}
                        onChange={(event) => setCommentForm(event.target.value)}
                        placeholder="Escribe un comentario..."
                        required
                      />
                      <Button type="submit" size="sm" disabled={submitting}>Comentar</Button>
                    </form>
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
    </div>
  );
}
