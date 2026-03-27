export const PAGE_SIZE = 10;

export const STATUS_OPTIONS = [
  { value: 'OPEN', label: 'Abierto' },
  { value: 'IN_PROGRESS', label: 'En proceso' },
  { value: 'RESOLVED', label: 'Resuelto' },
  { value: 'CLOSED', label: 'Cerrado' },
];

export const STATUS_TRANSITIONS = {
  OPEN: ['IN_PROGRESS'],
  IN_PROGRESS: ['RESOLVED', 'CLOSED'],
  RESOLVED: ['CLOSED'],
  CLOSED: [],
};

export const PRIORITY_OPTIONS = [
  { value: 'LOW', label: 'Baja' },
  { value: 'MEDIUM', label: 'Media' },
  { value: 'HIGH', label: 'Alta' },
];

export function resolveApiData(response) {
  return response?.data?.data ?? response?.data ?? {};
}

export function getErrorMessage(error, fallback = 'Ocurrio un error inesperado.') {
  const statusCode = error?.response?.status || error?.response?.data?.statusCode;
  const responseMessage = error?.response?.data?.message;

  if (statusCode === 401) return 'Tu sesion expiro. Inicia sesion nuevamente.';
  if (statusCode === 403) return 'No tienes permisos para esta accion.';
  if (statusCode === 404) return 'No se encontro el recurso solicitado.';
  if (statusCode === 502) return 'Servicio de tickets temporalmente no disponible. Intenta nuevamente en unos segundos.';

  if (Array.isArray(responseMessage)) {
    return responseMessage.join(', ');
  }

  return responseMessage || error?.message || fallback;
}

export function statusLabel(status) {
  return STATUS_OPTIONS.find((item) => item.value === status)?.label || status;
}

export function priorityLabel(priority) {
  return PRIORITY_OPTIONS.find((item) => item.value === priority)?.label || priority;
}

export function dateTimeLabel(value) {
  if (!value) return '--';
  return new Date(value).toLocaleString('es-GT');
}

export function getStatusClassName(status) {
  if (status === 'OPEN') return 'tickets-status-open';
  if (status === 'IN_PROGRESS') return 'tickets-status-progress';
  if (status === 'RESOLVED') return 'tickets-status-resolved';
  if (status === 'CLOSED') return 'tickets-status-closed';
  return 'tickets-status-open';
}

export function getAllowedStatusOptions(currentStatus) {
  const allowed = STATUS_TRANSITIONS[currentStatus] || [];
  return STATUS_OPTIONS.filter((item) => allowed.includes(item.value));
}
