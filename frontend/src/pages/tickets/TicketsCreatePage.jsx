import { useEffect, useMemo, useState } from 'react';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import Loading from '../../components/ui/Loading';
import { ticketsApi } from '../../api/tickets';
import { useAuth } from '../../context/useAuth';
import { ROLE_NAME } from '../../constants/roles';
import {
  getErrorMessage,
  priorityLabel,
  resolveApiData,
} from './ticketsUtils';
import '../../styles/pages.css';
import './TicketsWorkspace.css';

export default function TicketsCreatePage() {
  const { user } = useAuth();
  const isAdmin = user?.rol === ROLE_NAME.ADMIN;
  const isServiceDesk = user?.rol === ROLE_NAME.SERVICE_DESK;
  const canCreateTickets = !isAdmin && !isServiceDesk;
  const canSeePriority = isAdmin || isServiceDesk;

  const [loadingCatalogs, setLoadingCatalogs] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [incidentTypes, setIncidentTypes] = useState([]);
  const [createForm, setCreateForm] = useState({
    title: '',
    description: '',
    type: '',
    incident: '',
  });

  const selectedType = useMemo(() => {
    return incidentTypes.find((item) => item.code === createForm.type) || null;
  }, [incidentTypes, createForm.type]);

  const incidents = useMemo(() => {
    return selectedType?.incidents || [];
  }, [selectedType]);

  const selectedIncident = useMemo(() => {
    return incidents.find((item) => item.code === createForm.incident) || null;
  }, [incidents, createForm.incident]);

  useEffect(() => {
    const loadCatalogs = async () => {
      setLoadingCatalogs(true);
      setError('');
      try {
        const response = await ticketsApi.listCatalogs();
        const data = resolveApiData(response);
        const nextTypes = data.incidentTypes || [];
        setIncidentTypes(nextTypes);

        if (nextTypes.length > 0) {
          const firstType = nextTypes[0];
          const firstIncident = firstType.incidents?.[0]?.code || '';
          setCreateForm((prev) => ({
            ...prev,
            type: prev.type || firstType.code,
            incident: prev.incident || firstIncident,
          }));
        }
      } catch (err) {
        setError(getErrorMessage(err, 'No se pudieron cargar los catalogos de tickets.'));
      } finally {
        setLoadingCatalogs(false);
      }
    };

    loadCatalogs();
  }, []);

  const handleCreate = async (event) => {
    event.preventDefault();
    setError('');
    setFeedback('');
    setSubmitting(true);

    try {
      await ticketsApi.create({
        title: createForm.title.trim(),
        description: createForm.description.trim(),
        type: createForm.type,
        incident: createForm.incident,
      });

      setFeedback('Ticket creado correctamente.');
      setCreateForm((prev) => ({
        ...prev,
        title: '',
        description: '',
      }));
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo crear el ticket.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Crear Ticket</h1>
          <p>Registra una incidencia nueva y el sistema asigna la prioridad segun el incidente.</p>
        </div>
      </div>

      {error ? <Alert type="error">{error}</Alert> : null}
      {feedback ? <Alert type="success">{feedback}</Alert> : null}

      {!canCreateTickets ? (
        <Alert type="info">Tu rol no puede crear tickets.</Alert>
      ) : null}

      {loadingCatalogs ? <Loading message="Cargando catalogos..." /> : null}

      {!loadingCatalogs && canCreateTickets ? (
        <form className="page-form tickets-create-form" onSubmit={handleCreate}>
          <div className="form-group">
            <label htmlFor="ticketTitle">Titulo</label>
            <input
              id="ticketTitle"
              value={createForm.title}
              onChange={(event) => setCreateForm((prev) => ({ ...prev, title: event.target.value }))}
              maxLength={160}
              required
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
                  const firstIncident = nextType?.incidents?.[0]?.code || '';
                  setCreateForm((prev) => ({
                    ...prev,
                    type: event.target.value,
                    incident: firstIncident,
                  }));
                }}
                required
              >
                {incidentTypes.map((type) => (
                  <option key={type.code} value={type.code}>{type.name}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="ticketIncident">Incidente</label>
              <select
                id="ticketIncident"
                value={createForm.incident}
                onChange={(event) => setCreateForm((prev) => ({ ...prev, incident: event.target.value }))}
                required
              >
                {incidents.map((incident) => (
                  <option key={incident.code} value={incident.code}>{incident.name}</option>
                ))}
              </select>
            </div>
          </div>

          {canSeePriority ? (
            <div className="form-group">
              <label htmlFor="ticketPriority">Prioridad asociada</label>
              <input
                id="ticketPriority"
                value={priorityLabel(selectedIncident?.priority || '--')}
                readOnly
              />
            </div>
          ) : null}

          <div className="form-actions">
            <Button type="submit" disabled={submitting}>Crear ticket</Button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
