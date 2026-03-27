import { useCallback, useEffect, useMemo, useState } from 'react';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import DataTable from '../../components/ui/DataTable';
import Loading from '../../components/ui/Loading';
import Modal from '../../components/ui/Modal';
import { qualityApi } from '../../api/quality';
import { usersApi } from '../../api/users';
import { ROLE_NAME } from '../../constants/roles';
import { useAuth } from '../../context/useAuth';
import '../../styles/pages.css';
import './Quality.css';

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

export default function QualitySampling({ viewMode = 'all' }) {
  const { user } = useAuth();
  const currentRole =
    typeof user?.rol === 'string' ? user.rol : user?.rol?.name;
  const currentUserId = Number(user?.id) || 0;

  const isAdmin = currentRole === ROLE_NAME.ADMIN;
  const isSupervisor = currentRole === ROLE_NAME.SUPERVISOR_QC || isAdmin;
  const isOperator = currentRole === ROLE_NAME.OPERATOR_QC || isAdmin;
  const isSupervisorView = viewMode === 'supervisor';
  const isOperatorView = viewMode === 'operator';
  const canShowAssignAction = !isOperatorView;
  const canShowAnalyzeAction = !isSupervisorView;
  const canShowReleaseAction = !isOperatorView;

  const [statusFilter, setStatusFilter] = useState('');
  const [batches, setBatches] = useState([]);
  const [operatorOptions, setOperatorOptions] = useState([]);
  const [loadingOperatorOptions, setLoadingOperatorOptions] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [modal, setModal] = useState(null);
  const [assignOperatorId, setAssignOperatorId] = useState('');
  const [assignComment, setAssignComment] = useState('');
  const [analyzeDecision, setAnalyzeDecision] = useState('APPROVED');
  const [analyzeType, setAnalyzeType] = useState('');
  const [analyzeComments, setAnalyzeComments] = useState('');
  const [releaseComment, setReleaseComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const operatorNameById = useMemo(() => {
    const map = new Map();

    operatorOptions.forEach((option) => {
      const id = Number(option.value);

      if (Number.isInteger(id) && id > 0) {
        map.set(id, option.label);
      }
    });

    return map;
  }, [operatorOptions]);

  const fetchBatches = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = statusFilter ? { status: statusFilter } : {};

      if (isOperatorView && !isAdmin && currentUserId > 0) {
        params.assignedTo = currentUserId;
      }

      const response = await qualityApi.listBatches(params);
      const data = resolveApiData(response);
      setBatches(data.batches || []);
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudieron cargar los lotes de quality.'));
    } finally {
      setLoading(false);
    }
  }, [currentUserId, isAdmin, isOperatorView, statusFilter]);

  const fetchOperatorOptions = useCallback(async (options = {}) => {
    const { silent = false } = options;

    try {
      setLoadingOperatorOptions(true);
      const response = await usersApi.listOptions({
        rol: ROLE_NAME.OPERATOR_QC,
        estado: 'ACTIVE',
      });
      const data = resolveApiData(response);
      setOperatorOptions(data.options || []);
    } catch (err) {
      if (!silent) {
        setError(getErrorMessage(err, 'No se pudieron cargar los operadores de calidad.'));
      }
      setOperatorOptions([]);
    } finally {
      setLoadingOperatorOptions(false);
    }
  }, []);

  useEffect(() => {
    fetchBatches();
  }, [fetchBatches]);

  useEffect(() => {
    fetchOperatorOptions({ silent: true });
  }, [fetchOperatorOptions]);

  const resetModalState = () => {
    setAssignOperatorId('');
    setAssignComment('');
    setAnalyzeDecision('APPROVED');
    setAnalyzeType('');
    setAnalyzeComments('');
    setReleaseComment('');
    setModal(null);
  };

  const openAssignModal = useCallback((row) => {
    setAssignOperatorId('');
    setAssignComment('');
    fetchOperatorOptions();
    setModal({ type: 'assign', row });
  }, [fetchOperatorOptions]);

  const openAnalyzeModal = useCallback((row) => {
    setAnalyzeDecision('APPROVED');
    setAnalyzeType('');
    setAnalyzeComments('');
    setModal({ type: 'analyze', row });
  }, []);

  const openReleaseModal = useCallback((row) => {
    setReleaseComment('');
    setModal({ type: 'release', row });
  }, []);

  const handleAssign = async () => {
    if (isSubmitting) {
      return;
    }

    const row = modal?.row;
    const operatorId = Number(assignOperatorId);

    if (!row?.id) {
      return;
    }

    if (!Number.isInteger(operatorId) || operatorId <= 0) {
      setError('Debes ingresar un ID de operador válido.');
      return;
    }

    if (!currentUserId) {
      setError('No se pudo identificar el usuario autenticado.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError('');
      setSuccess('');
      await qualityApi.assignBatch(row.id, {
        operatorId,
        performedBy: currentUserId,
        comment: assignComment.trim() || undefined,
      });
      setSuccess('Lote enviado a análisis correctamente.');
      resetModalState();
      fetchBatches();
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo asignar el lote.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAnalyze = async () => {
    if (isSubmitting) {
      return;
    }

    const row = modal?.row;

    if (!row?.id) {
      return;
    }

    if (!currentUserId) {
      setError('No se pudo identificar el usuario autenticado.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError('');
      setSuccess('');
      await qualityApi.analyzeBatch(row.id, {
        analystId: currentUserId,
        decision: analyzeDecision,
        analysisType: analyzeType.trim() || undefined,
        comments: analyzeComments.trim() || undefined,
        skipAssignmentCheck: isAdmin ? true : undefined,
      });
      setSuccess('Análisis registrado correctamente.');
      resetModalState();
      fetchBatches();
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo registrar el análisis.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRelease = async () => {
    if (isSubmitting) {
      return;
    }

    const row = modal?.row;

    if (!row?.id) {
      return;
    }

    if (!currentUserId) {
      setError('No se pudo identificar el usuario autenticado.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError('');
      setSuccess('');
      await qualityApi.releaseBatch(row.id, {
        performedBy: currentUserId,
        comment: releaseComment.trim() || undefined,
      });
      setSuccess('Lote liberado y enviado a inventario.');
      resetModalState();
      fetchBatches();
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo liberar el lote.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatDate = (value) => {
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
      hour12: false,
      timeZone: 'America/Guatemala',
    });
  };

  const columns = useMemo(() => [
    { key: 'batchNumber', label: 'Lote' },
    {
      key: 'productName',
      label: 'Producto',
      render: (row) => row.productName || '--',
    },
    {
      key: 'status',
      label: 'Estado',
      render: (row) => <Badge estado={row.status} />,
    },
    {
      key: 'assignedTo',
      label: 'Operador asignado',
      render: (row) => {
        const assignedName =
          row.assignedToName || row.assignedOperatorName || row.operatorName;

        if (assignedName) {
          return assignedName;
        }

        const assignedId = Number(row.assignedTo);

        if (Number.isInteger(assignedId) && assignedId > 0) {
          return operatorNameById.get(assignedId) || String(assignedId);
        }

        return '--';
      },
    },
    {
      key: 'receivedAt',
      label: 'Recibido',
      render: (row) => formatDate(row.receivedAt),
    },
    {
      key: 'acciones',
      label: 'Acciones',
      width: '320px',
      render: (row) => {
        const canAssign =
          canShowAssignAction && isSupervisor && row.status === 'PENDING';
        const canAnalyzeByRole = isOperator && row.status === 'ANALYZING';
        const canAnalyzeByAssignment =
          isAdmin || !row.assignedTo || Number(row.assignedTo) === currentUserId;
        const canAnalyze =
          canShowAnalyzeAction && canAnalyzeByRole && canAnalyzeByAssignment;
        const canRelease =
          canShowReleaseAction && isSupervisor && row.status === 'APPROVED';

        const actionButtons = [];

        if (canShowAssignAction) {
          actionButtons.push(
            <Button
              key="assign"
              size="sm"
              variant="primary"
              onClick={() => openAssignModal(row)}
              disabled={!canAssign}
            >
              Asignar análisis
            </Button>,
          );
        }

        if (canShowAnalyzeAction) {
          actionButtons.push(
            <Button
              key="analyze"
              size="sm"
              variant="secondary"
              onClick={() => openAnalyzeModal(row)}
              disabled={!canAnalyze}
            >
              Aprobación/Rechazo
            </Button>,
          );
        }

        if (canShowReleaseAction) {
          actionButtons.push(
            <Button
              key="release"
              size="sm"
              variant="primary"
              onClick={() => openReleaseModal(row)}
              disabled={!canRelease}
            >
              Liberar
            </Button>,
          );
        }

        return (
          <div className="table-actions">
            {actionButtons}
          </div>
        );
      },
    },
  ], [
    canShowAnalyzeAction,
    canShowAssignAction,
    canShowReleaseAction,
    currentUserId,
    isAdmin,
    isOperator,
    isSupervisor,
    operatorNameById,
    openAnalyzeModal,
    openAssignModal,
    openReleaseModal,
  ]);

  const pageTitle = isOperatorView
    ? 'Muestreo de calidad - Operador'
    : 'Muestreo de calidad - Supervisión';
  const pageDescription = isOperatorView
    ? 'Registra el análisis del lote asignado y documenta aprobación o rechazo.'
    : 'Asigna lotes a operadores y libera lotes aprobados hacia inventario.';

  const modalTitle =
    modal?.type === 'assign'
      ? 'Asignar lote a operador'
      : modal?.type === 'analyze'
        ? 'Registrar análisis'
        : 'Liberar lote';

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>{pageTitle}</h1>
          <p>{pageDescription}</p>
        </div>
      </div>

      {error ? <Alert type="error">{error}</Alert> : null}
      {success ? <Alert type="success">{success}</Alert> : null}

      <div className="quality-filters">
        <div className="quality-filter-field">
          <label htmlFor="quality-status">Estado</label>
          <select
            id="quality-status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="quality-input"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div className="quality-filter-actions">
          <Button onClick={fetchBatches}>Filtrar</Button>
        </div>
      </div>

      {loading ? (
        <Loading message="Cargando lotes de quality..." />
      ) : (
        <DataTable
          columns={columns}
          data={batches}
          emptyMessage="No hay lotes para mostrar"
        />
      )}

      {modal ? (
        <Modal
          title={modalTitle}
          onConfirm={() => {
            if (modal.type === 'assign') {
              return handleAssign();
            }

            if (modal.type === 'analyze') {
              return handleAnalyze();
            }

            return handleRelease();
          }}
          onCancel={resetModalState}
          confirmText={modal.type === 'release' ? 'Liberar' : 'Guardar'}
          confirmVariant={modal.type === 'release' ? 'primary' : undefined}
        >
          {modal.type === 'assign' ? (
            <div className="quality-modal-form">
              <p>
                Lote: <strong>{modal.row.batchNumber}</strong>
              </p>
              <label htmlFor="operatorId">Operador QC</label>
              <select
                id="operatorId"
                className="quality-input"
                value={assignOperatorId}
                onChange={(event) => setAssignOperatorId(event.target.value)}
              >
                <option value="" disabled>
                  {loadingOperatorOptions
                    ? 'Cargando operadores...'
                    : 'Selecciona un operador'}
                </option>
                {operatorOptions.map((option) => (
                  <option key={option.value} value={String(option.value)}>
                    {option.label}
                  </option>
                ))}
              </select>
              <label htmlFor="assignComment">Comentario</label>
              <textarea
                id="assignComment"
                className="quality-input quality-textarea"
                value={assignComment}
                onChange={(event) => setAssignComment(event.target.value)}
                placeholder="Opcional"
              />
            </div>
          ) : null}

          {modal.type === 'analyze' ? (
            <div className="quality-modal-form">
              <p>
                Lote: <strong>{modal.row.batchNumber}</strong>
              </p>
              <label htmlFor="decision">Decisión</label>
              <select
                id="decision"
                className="quality-input"
                value={analyzeDecision}
                onChange={(event) => setAnalyzeDecision(event.target.value)}
              >
                <option value="APPROVED">APPROVED</option>
                <option value="REJECTED">REJECTED</option>
              </select>

              <label htmlFor="analysisType">Tipo de análisis</label>
              <input
                id="analysisType"
                type="text"
                className="quality-input"
                value={analyzeType}
                onChange={(event) => setAnalyzeType(event.target.value)}
                placeholder="Ej: Microbiológico"
              />

              <label htmlFor="analysisComments">Comentario / justificación</label>
              <textarea
                id="analysisComments"
                className="quality-input quality-textarea"
                value={analyzeComments}
                onChange={(event) => setAnalyzeComments(event.target.value)}
              />
            </div>
          ) : null}

          {modal.type === 'release' ? (
            <div className="quality-modal-form">
              <p>
                Se liberará el lote <strong>{modal.row.batchNumber}</strong> para traslado a inventario.
              </p>
              <label htmlFor="releaseComment">Comentario</label>
              <textarea
                id="releaseComment"
                className="quality-input quality-textarea"
                value={releaseComment}
                onChange={(event) => setReleaseComment(event.target.value)}
                placeholder="Opcional"
              />
            </div>
          ) : null}
        </Modal>
      ) : null}
    </div>
  );
}