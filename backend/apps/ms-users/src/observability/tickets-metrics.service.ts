import { Injectable } from '@nestjs/common';

type LabeledHistogramObserver = {
  observe: (value: number) => void;
};

type LabeledCounterObserver = {
  inc: () => void;
};

type HistogramMetric = {
  labels: (...labels: string[]) => LabeledHistogramObserver;
};

type CounterMetric = {
  labels: (...labels: string[]) => LabeledCounterObserver;
};

type PromClientLike = {
  Histogram: new (config: {
    name: string;
    help: string;
    labelNames: string[];
    buckets?: number[];
  }) => HistogramMetric;
  Counter: new (config: {
    name: string;
    help: string;
    labelNames: string[];
  }) => CounterMetric;
  register: {
    getSingleMetric: (name: string) => unknown;
  };
};

const promClient = require('prom-client') as PromClientLike;

/**
 * Servicio de métricas de dominio para tickets.
 * Rastrea eventos del ciclo de vida de tickets para observabilidad de negocio.
 * Expone métricas específicas del dominio con labels contextuales.
 */
@Injectable()
export class TicketsMetricsService {
  private readonly ticketsCreatedTotal: CounterMetric;
  private readonly ticketsClosedTotal: CounterMetric;
  private readonly ticketsStatusChangesTotal: CounterMetric;
  private readonly ticketsAssignedTotal: CounterMetric;
  private readonly ticketsOpenDurationSeconds: HistogramMetric;
  private readonly ticketsCommentsTotal: CounterMetric;

  constructor() {
    // Tickets creados totales [priority, type, incident]
    const existingCreatedMetric = promClient.register.getSingleMetric(
      'tickets_created_total',
    );
    if (existingCreatedMetric) {
      this.ticketsCreatedTotal = existingCreatedMetric as CounterMetric;
    } else {
      this.ticketsCreatedTotal = new promClient.Counter({
        name: 'tickets_created_total',
        help: 'Total tickets created, grouped by priority, type and incident',
        labelNames: ['priority', 'type', 'incident'],
      });
    }

    // Tickets cerrados totales [priority, type, resolution_status]
    const existingClosedMetric = promClient.register.getSingleMetric(
      'tickets_closed_total',
    );
    if (existingClosedMetric) {
      this.ticketsClosedTotal = existingClosedMetric as CounterMetric;
    } else {
      this.ticketsClosedTotal = new promClient.Counter({
        name: 'tickets_closed_total',
        help: 'Total tickets closed, grouped by priority, type and resolution status',
        labelNames: ['priority', 'type', 'resolution_status'],
      });
    }

    // Cambios de estado [from_status, to_status]
    const existingStatusChangesMetric = promClient.register.getSingleMetric(
      'tickets_status_changes_total',
    );
    if (existingStatusChangesMetric) {
      this.ticketsStatusChangesTotal =
        existingStatusChangesMetric as CounterMetric;
    } else {
      this.ticketsStatusChangesTotal = new promClient.Counter({
        name: 'tickets_status_changes_total',
        help: 'Total status changes for tickets',
        labelNames: ['from_status', 'to_status'],
      });
    }

    // Tickets asignados [assigned_to_role, assigner_role]
    const existingAssignedMetric = promClient.register.getSingleMetric(
      'tickets_assigned_total',
    );
    if (existingAssignedMetric) {
      this.ticketsAssignedTotal = existingAssignedMetric as CounterMetric;
    } else {
      this.ticketsAssignedTotal = new promClient.Counter({
        name: 'tickets_assigned_total',
        help: 'Total tickets assigned to users',
        labelNames: ['assigned_to_role', 'assigner_role'],
      });
    }

    // Duración de tickets abiertos [priority, type]
    const existingOpenDurationMetric = promClient.register.getSingleMetric(
      'tickets_open_duration_seconds',
    );
    if (existingOpenDurationMetric) {
      this.ticketsOpenDurationSeconds =
        existingOpenDurationMetric as HistogramMetric;
    } else {
      this.ticketsOpenDurationSeconds = new promClient.Histogram({
        name: 'tickets_open_duration_seconds',
        help: 'Duration in seconds that tickets remain open before closing',
        labelNames: ['priority', 'type'],
        buckets: [60, 300, 900, 1800, 3600, 7200, 14400, 86400], // 1m, 5m, 15m, 30m, 1h, 2h, 4h, 1d
      });
    }

    // Comentarios añadidos [user_role, comment_type]
    const existingCommentsMetric = promClient.register.getSingleMetric(
      'tickets_comments_total',
    );
    if (existingCommentsMetric) {
      this.ticketsCommentsTotal = existingCommentsMetric as CounterMetric;
    } else {
      this.ticketsCommentsTotal = new promClient.Counter({
        name: 'tickets_comments_total',
        help: 'Total comments added to tickets',
        labelNames: ['user_role', 'comment_type'],
      });
    }
  }

  /**
   * Registra la creación de un nuevo ticket.
   * @param priority - Prioridad del ticket (HIGH, MEDIUM, LOW)
   * @param type - Tipo de ticket (INCIDENT, REQUEST, PROBLEM)
   * @param incident - Código del incidente
   */
  recordTicketCreated(
    priority: string,
    type: string,
    incident: string,
  ): void {
    const normalizedPriority = priority || 'unknown';
    const normalizedType = type || 'unknown';
    const normalizedIncident = incident || 'unknown';

    this.ticketsCreatedTotal
      .labels(normalizedPriority, normalizedType, normalizedIncident)
      .inc();
  }

  /**
   * Registra el cierre de un ticket.
   * @param priority - Prioridad del ticket
   * @param type - Tipo de ticket
   * @param resolutionStatus - Estado de resolución (RESOLVED, UNRESOLVED, DUPLICATE)
   */
  recordTicketClosed(
    priority: string,
    type: string,
    resolutionStatus: string,
  ): void {
    const normalizedPriority = priority || 'unknown';
    const normalizedType = type || 'unknown';
    const normalizedStatus = resolutionStatus || 'unknown';

    this.ticketsClosedTotal
      .labels(normalizedPriority, normalizedType, normalizedStatus)
      .inc();
  }

  /**
   * Registra un cambio de estado.
   * @param fromStatus - Estado anterior
   * @param toStatus - Estado nuevo
   */
  recordStatusChange(fromStatus: string, toStatus: string): void {
    const normalizedFrom = fromStatus || 'unknown';
    const normalizedTo = toStatus || 'unknown';

    this.ticketsStatusChangesTotal.labels(normalizedFrom, normalizedTo).inc();
  }

  /**
   * Registra la asignación de un ticket.
   * @param assignedToRole - Rol del usuario asignado
   * @param assignerRole - Rol del usuario que asigna
   */
  recordTicketAssigned(assignedToRole: string, assignerRole: string): void {
    const normalizedAssignedRole = assignedToRole || 'unknown';
    const normalizedAssignerRole = assignerRole || 'unknown';

    this.ticketsAssignedTotal
      .labels(normalizedAssignedRole, normalizedAssignerRole)
      .inc();
  }

  /**
   * Registra la duración de un ticket desde que fue creado hasta que fue cerrado.
   * @param durationSeconds - Tiempo en segundos que estuvo abierto
   * @param priority - Prioridad del ticket
   * @param type - Tipo de ticket
   */
  recordTicketResolutionTime(
    durationSeconds: number,
    priority: string,
    type: string,
  ): void {
    const normalizedPriority = priority || 'unknown';
    const normalizedType = type || 'unknown';

    this.ticketsOpenDurationSeconds
      .labels(normalizedPriority, normalizedType)
      .observe(durationSeconds);
  }

  /**
   * Registra la adición de un comentario.
   * @param userRole - Rol del usuario que comenta
   * @param commentType - Tipo de comentario (internal, customer_response)
   */
  recordCommentAdded(userRole: string, commentType: string): void {
    const normalizedRole = userRole || 'unknown';
    const normalizedType = commentType || 'unknown';

    this.ticketsCommentsTotal.labels(normalizedRole, normalizedType).inc();
  }
}
