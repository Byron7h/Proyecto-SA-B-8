import {
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { InjectRepository } from '@nestjs/typeorm';
import { firstValueFrom } from 'rxjs';
import { Repository } from 'typeorm';
import { NotificationsClient } from '../notifications/notifications.client';
import { ROLE_NAME } from '../users/constants/role.constants';
import { UserStatus } from '../users/constants/user.constants';
import { UserEntity } from '../users/entities/user.entity';
import { UserRoleEntity } from '../users/entities/user-role.entity';
import { LogsService } from '../log/logs.service';
import {
  TICKET_HISTORY_EVENT,
  TICKET_STATUS,
  TicketHistoryEvent,
  TicketStatus,
} from './constants/ticket.constants';
import { TicketsAddCommentDto } from './dto/add-ticket-comment.dto';
import { TicketsAssignDto } from './dto/assign-ticket.dto';
import { TicketsChangeStatusDto } from './dto/change-ticket-status.dto';
import { TicketsCloseDto } from './dto/close-ticket.dto';
import { TicketsCreateDto } from './dto/create-ticket.dto';
import { TicketsGetOneDto } from './dto/get-ticket.dto';
import { TicketsListAdminDto } from './dto/list-admin-tickets.dto';
import { TicketsListCommentsDto } from './dto/list-ticket-comments.dto';
import { TicketsListHistoryDto } from './dto/list-ticket-history.dto';
import { TicketsListMineDto } from './dto/list-my-tickets.dto';
import { TicketCommentEntity } from './entities/ticket-comment.entity';
import { TicketHistoryEntity } from './entities/ticket-history.entity';
import { TicketIncidentEntity } from './entities/ticket-incident.entity';
import { TicketIncidentTypeEntity } from './entities/ticket-incident-type.entity';
import { TicketEntity } from './entities/ticket.entity';
import { ResourceNotFoundException } from '../exceptions/resource-not-found.exception';
import { ValidationFailedException } from '../exceptions/validation-failed.exception';
import { TicketsMetricsService } from '../observability/tickets-metrics.service';

@Injectable()
/**
 * Servicio de dominio para gestión de tickets.
 * Centraliza reglas de negocio, auditoría y notificaciones del módulo.
 * Mantiene logs INFO para eventos exitosos y delega errores al filtro global.
 */
export class TicketsService {
  private readonly logger = new Logger(TicketsService.name);

  constructor(
    @InjectRepository(TicketEntity)
    private readonly ticketRepository: Repository<TicketEntity>,
    @InjectRepository(TicketCommentEntity)
    private readonly ticketCommentRepository: Repository<TicketCommentEntity>,
    @InjectRepository(TicketHistoryEntity)
    private readonly ticketHistoryRepository: Repository<TicketHistoryEntity>,
    @InjectRepository(TicketIncidentTypeEntity)
    private readonly incidentTypeRepository: Repository<TicketIncidentTypeEntity>,
    @InjectRepository(TicketIncidentEntity)
    private readonly incidentRepository: Repository<TicketIncidentEntity>,
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    private readonly logsService: LogsService,
    private readonly notificationsClient: NotificationsClient,
    private readonly ticketsMetricsService: TicketsMetricsService,
    @Inject('MS_NOTIFICATIONS_CLIENT')
    private readonly notificationsMailClient: ClientProxy,
  ) {}

  async createTicket(
    payload: TicketsCreateDto,
  ): Promise<Record<string, unknown>> {
    // Valida actor y resuelve incidente/tipo para fijar prioridad desde catálogo.
    const creator = await this.getUserWithRoleOrFail(payload.currentUser.id);
    this.ensureUserIsActive(creator);
    this.ensureCanCreateTicket(creator);
    const typeCode = String(payload.type).trim();
    const incidentCode = String(payload.incident).trim();

    const incident = await this.resolveIncidentForTypeOrFail(
      typeCode,
      incidentCode,
    );

    const ticketToCreate: TicketEntity = this.ticketRepository.create({
      title: payload.title.trim(),
      description: payload.description.trim(),
      type: typeCode,
      incident: incident.code,
      priority: incident.priority as TicketEntity['priority'],
      status: TICKET_STATUS.OPEN,
      createdByUser: creator,
      assignedToUser: null,
      closedAt: null,
    });

    const ticket: TicketEntity =
      await this.ticketRepository.save(ticketToCreate);

    ticket.ticketNumber = this.generateTicketNumber(
      ticket.id,
      ticket.createdAt,
    );
    await this.ticketRepository.save(ticket);

    await this.createHistory(
      ticket,
      TICKET_HISTORY_EVENT.CREATED,
      creator,
      null,
      TICKET_STATUS.OPEN,
      {
        type: ticket.type,
        incident: ticket.incident,
        priority: ticket.priority,
      },
    );

    await this.logsService.createLog({
      userId: creator.id,
      action: 'TICKET_CREATED',
      entity: 'TICKET',
      entityId: String(ticket.id),
      details: {
        ticketNumber: ticket.ticketNumber,
        type: ticket.type,
        incident: ticket.incident,
        priority: ticket.priority,
      },
      ...this.getLogMeta(payload),
    });

    // Notifica a admins activos y al usuario creador sin bloquear la respuesta del endpoint.
    const adminUsers = await this.getActiveAdminUsers();

    for (const adminUser of adminUsers) {
      this.emitMailNotification({
        to: adminUser.email,
        templateKey: 'tickets.created-admin',
        variables: {
          username: adminUser.username,
          ticketNumber: ticket.ticketNumber,
          title: ticket.title,
          creatorName: creator.username,
          priority: this.toSpanishPriority(ticket.priority),
        },
      });
    }

    this.emitMailNotification({
      to: creator.email,
      templateKey: 'tickets.created-requester',
      variables: {
        username: creator.username,
        ticketNumber: ticket.ticketNumber,
        title: ticket.title,
        priority: this.toSpanishPriority(ticket.priority),
      },
    });

    const freshTicket = await this.getTicketWithUsersOrFail(ticket.id);

    this.logger.log({
      message: `Ticket ${freshTicket.ticketNumber} creado exitosamente`,
      service: 'ms-users',
      traceId: null,
    });

    // Registra métrica de ticket creado
    this.ticketsMetricsService.recordTicketCreated(
      ticket.priority,
      ticket.type,
      ticket.incident || 'unknown',
    );

    return this.success(201, 'Ticket creado correctamente', {
      ticket: this.buildTicketResponse(freshTicket),
    });
  }

  async listMine(
    payload: TicketsListMineDto,
  ): Promise<Record<string, unknown>> {
    // Lista tickets donde el usuario es creador o responsable, con filtros opcionales.
    const actor = await this.getUserWithRoleOrFail(payload.currentUser.id);
    this.ensureUserIsActive(actor);

    const page = payload.page ?? 1;
    const limit = payload.limit ?? 20;

    const query = this.ticketRepository
      .createQueryBuilder('ticket')
      .leftJoinAndSelect('ticket.createdByUser', 'createdByUser')
      .leftJoinAndSelect('createdByUser.userRoles', 'createdByUserRole')
      .leftJoinAndSelect('createdByUserRole.role', 'createdByRole')
      .leftJoinAndSelect('ticket.assignedToUser', 'assignedToUser')
      .leftJoinAndSelect('assignedToUser.userRoles', 'assignedUserRole')
      .leftJoinAndSelect('assignedUserRole.role', 'assignedRole')
      .where('createdByUser.id = :userId OR assignedToUser.id = :userId', {
        userId: actor.id,
      });

    if (payload.status) {
      query.andWhere('ticket.status = :status', { status: payload.status });
    }

    if (payload.type) {
      query.andWhere('ticket.type = :type', { type: payload.type });
    }

    if (payload.incident) {
      const incidentCode = String(payload.incident).trim();
      query.andWhere('ticket.incident = :incident', {
        incident: incidentCode,
      });
    }

    if (payload.priority) {
      query.andWhere('ticket.priority = :priority', {
        priority: payload.priority,
      });
    }

    query
      .addSelect(
        "CASE WHEN ticket.priority = 'HIGH' THEN 1 WHEN ticket.priority = 'MEDIUM' THEN 2 WHEN ticket.priority = 'LOW' THEN 3 ELSE 4 END",
        'priority_order',
      )
      .orderBy('priority_order', 'ASC')
      .addOrderBy('ticket.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [tickets, total] = await query.getManyAndCount();

    return this.success(200, 'Tickets obtenidos correctamente', {
      tickets: tickets.map((ticket) => this.buildTicketResponse(ticket)),
      meta: {
        total,
        page,
        limit,
      },
    });
  }

  async listCatalogs(): Promise<Record<string, unknown>> {
    // Expone catálogo jerárquico tipo -> incidentes activos para formularios de UI.
    const types = await this.incidentTypeRepository.find({
      where: { isActive: true },
      relations: { incidents: true },
      order: {
        code: 'ASC',
        incidents: {
          sortOrder: 'ASC',
          code: 'ASC',
        },
      },
    });

    return this.success(200, 'Catalogos de tickets obtenidos correctamente', {
      incidentTypes: types.map((type) => {
        const incidents = type.incidents ?? [];
        const sortedIncidents = incidents
          .filter((incident) => incident.isActive)
          .sort((a, b) => {
            if (a.sortOrder !== b.sortOrder) {
              return a.sortOrder - b.sortOrder;
            }

            return a.code.localeCompare(b.code);
          });

        return {
          code: type.code,
          name: type.name,
          description: type.description,
          incidents: sortedIncidents.map((incident) => ({
            code: incident.code,
            name: incident.name,
            priority: incident.priority,
          })),
        };
      }),
    });
  }

  async listAdmin(
    payload: TicketsListAdminDto,
  ): Promise<Record<string, unknown>> {
    // Vista global para administración con filtros avanzados y orden por prioridad/fecha.
    const actor = await this.getUserWithRoleOrFail(payload.currentUser.id);
    this.ensureUserIsActive(actor);
    this.ensureAdmin(actor);

    const page = payload.page ?? 1;
    const limit = payload.limit ?? 20;

    const query = this.ticketRepository
      .createQueryBuilder('ticket')
      .leftJoinAndSelect('ticket.createdByUser', 'createdByUser')
      .leftJoinAndSelect('createdByUser.userRoles', 'createdByUserRole')
      .leftJoinAndSelect('createdByUserRole.role', 'createdByRole')
      .leftJoinAndSelect('ticket.assignedToUser', 'assignedToUser')
      .leftJoinAndSelect('assignedToUser.userRoles', 'assignedUserRole')
      .leftJoinAndSelect('assignedUserRole.role', 'assignedRole');

    if (payload.status) {
      query.andWhere('ticket.status = :status', { status: payload.status });
    }

    if (payload.type) {
      query.andWhere('ticket.type = :type', { type: payload.type });
    }

    if (payload.incident) {
      const incidentCode = String(payload.incident).trim();
      query.andWhere('ticket.incident = :incident', {
        incident: incidentCode,
      });
    }

    if (payload.priority) {
      query.andWhere('ticket.priority = :priority', {
        priority: payload.priority,
      });
    }

    if (payload.assigneeUserId) {
      query.andWhere('assignedToUser.id = :assigneeUserId', {
        assigneeUserId: payload.assigneeUserId,
      });
    }

    if (payload.fromDate) {
      query.andWhere('ticket.createdAt >= :fromDate', {
        fromDate: this.parseRangeStart(payload.fromDate),
      });
    }

    if (payload.toDate) {
      query.andWhere('ticket.createdAt <= :toDate', {
        toDate: this.parseRangeEnd(payload.toDate),
      });
    }

    query
      .addSelect(
        "CASE WHEN ticket.priority = 'HIGH' THEN 1 WHEN ticket.priority = 'MEDIUM' THEN 2 WHEN ticket.priority = 'LOW' THEN 3 ELSE 4 END",
        'priority_order',
      )
      .orderBy('priority_order', 'ASC')
      .addOrderBy('ticket.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [tickets, total] = await query.getManyAndCount();

    return this.success(200, 'Tickets obtenidos correctamente', {
      tickets: tickets.map((ticket) => this.buildTicketResponse(ticket)),
      meta: {
        total,
        page,
        limit,
      },
    });
  }

  async getOne(payload: TicketsGetOneDto): Promise<Record<string, unknown>> {
    const actor = await this.getUserWithRoleOrFail(payload.currentUser.id);
    this.ensureUserIsActive(actor);

    const ticket = await this.getTicketWithUsersOrFail(payload.ticketId);
    this.ensureCanReadTicket(actor, ticket);

    return this.success(200, 'Ticket obtenido correctamente', {
      ticket: this.buildTicketResponse(ticket),
    });
  }

  async assign(payload: TicketsAssignDto): Promise<Record<string, unknown>> {
    const actor = await this.getUserWithRoleOrFail(payload.currentUser.id);
    this.ensureUserIsActive(actor);
    this.ensureAdmin(actor);

    const ticket = await this.getTicketWithUsersOrFail(payload.ticketId);

    if (ticket.assignedToUser) {
      this.rpcError(409, 'El ticket ya tiene un responsable asignado');
    }

    if (ticket.status !== TICKET_STATUS.OPEN) {
      this.rpcError(400, 'Solo se pueden asignar tickets en estado Abierto');
    }

    const assignee = await this.getUserWithRoleOrFail(payload.assigneeUserId);
    this.ensureUserIsActive(assignee);

    if (!this.hasRole(assignee, ROLE_NAME.SERVICE_DESK)) {
      this.rpcError(400, 'El responsable debe tener rol SERVICE_DESK');
    }

    ticket.assignedToUser = assignee;
    ticket.status = TICKET_STATUS.IN_PROGRESS;

    await this.ticketRepository.save(ticket);

    await this.createComment(ticket, actor, payload.comment);

    // Registra métrica de ticket asignado
    const assigneeRole = assignee.userRoles?.[0]?.role?.name || 'unknown';
    const assignerRole = actor.userRoles?.[0]?.role?.name || 'unknown';
    this.ticketsMetricsService.recordTicketAssigned(assigneeRole, assignerRole);

    // Registra cambio de estado de OPEN a IN_PROGRESS
    this.ticketsMetricsService.recordStatusChange(
      TICKET_STATUS.OPEN,
      TICKET_STATUS.IN_PROGRESS,
    );

    await this.createHistory(
      ticket,
      TICKET_HISTORY_EVENT.ASSIGNED,
      actor,
      null,
      null,
      {
        assignedToUserId: assignee.id,
      },
    );

    await this.createHistory(
      ticket,
      TICKET_HISTORY_EVENT.STATUS_CHANGED,
      actor,
      TICKET_STATUS.OPEN,
      TICKET_STATUS.IN_PROGRESS,
      {
        comment: payload.comment,
      },
    );

    await this.logsService.createLog({
      userId: actor.id,
      action: 'TICKET_ASSIGNED',
      entity: 'TICKET',
      entityId: String(ticket.id),
      details: {
        ticketNumber: ticket.ticketNumber,
        assignedToUserId: assignee.id,
      },
      ...this.getLogMeta(payload),
    });

    await this.notificationsClient.sendTicketAssignedEmail({
      to: assignee.email,
      username: assignee.username,
      ticketNumber: ticket.ticketNumber,
      status: this.toSpanishStatus(ticket.status),
      title: ticket.title,
    });

    await this.notificationsClient.sendTicketStatusChangedEmail({
      to: ticket.createdByUser.email,
      username: ticket.createdByUser.username,
      ticketNumber: ticket.ticketNumber,
      oldStatus: this.toSpanishStatus(TICKET_STATUS.OPEN),
      newStatus: this.toSpanishStatus(TICKET_STATUS.IN_PROGRESS),
      title: ticket.title,
    });

    const freshTicket = await this.getTicketWithUsersOrFail(ticket.id);

    this.logger.log({
      message: `Ticket ${freshTicket.ticketNumber} asignado exitosamente`,
      service: 'ms-users',
      traceId: null,
    });

    return this.success(200, 'Ticket asignado correctamente', {
      ticket: this.buildTicketResponse(freshTicket),
    });
  }

  async changeStatus(
    payload: TicketsChangeStatusDto,
  ): Promise<Record<string, unknown>> {
    // Aplica transición de estado validada y registra comentario + historial.
    const actor = await this.getUserWithRoleOrFail(payload.currentUser.id);
    this.ensureUserIsActive(actor);

    const ticket = await this.getTicketWithUsersOrFail(payload.ticketId);

    this.ensureCanUpdateStatus(actor, ticket);

    const newStatus = payload.newStatus;

    if (ticket.status === TICKET_STATUS.CLOSED) {
      this.rpcError(409, 'Un ticket cerrado no puede modificarse');
    }

    if (ticket.status === newStatus) {
      this.rpcError(400, 'El ticket ya se encuentra en ese estado');
    }

    if (!this.isAllowedTransition(ticket.status, newStatus)) {
      this.rpcError(400, 'Transición de estado no permitida');
    }

    const previousStatus = ticket.status;
    ticket.status = newStatus;

    if (newStatus === TICKET_STATUS.CLOSED) {
      ticket.closedAt = new Date();
    }

    await this.ticketRepository.save(ticket);

    // Registra cambio de estado
    this.ticketsMetricsService.recordStatusChange(previousStatus, newStatus);

    // Si se cierra, registra duración y cierre
    if (newStatus === TICKET_STATUS.CLOSED) {
      const durationSeconds =
        (new Date().getTime() - ticket.createdAt.getTime()) / 1000;
      this.ticketsMetricsService.recordTicketClosed(
        ticket.priority,
        ticket.type,
        'resolved',
      );
      this.ticketsMetricsService.recordTicketResolutionTime(
        durationSeconds,
        ticket.priority,
        ticket.type,
      );
    }

    await this.createComment(ticket, actor, payload.comment);

    await this.createHistory(
      ticket,
      TICKET_HISTORY_EVENT.STATUS_CHANGED,
      actor,
      previousStatus,
      newStatus,
      {
        comment: payload.comment,
      },
    );

    if (newStatus === TICKET_STATUS.CLOSED) {
      await this.createHistory(
        ticket,
        TICKET_HISTORY_EVENT.CLOSED,
        actor,
        previousStatus,
        newStatus,
        {
          comment: payload.comment,
        },
      );
    }

    await this.logsService.createLog({
      userId: actor.id,
      action:
        newStatus === TICKET_STATUS.CLOSED
          ? 'TICKET_CLOSED'
          : 'TICKET_STATUS_CHANGED',
      entity: 'TICKET',
      entityId: String(ticket.id),
      details: {
        ticketNumber: ticket.ticketNumber,
        fromStatus: previousStatus,
        toStatus: newStatus,
      },
      ...this.getLogMeta(payload),
    });

    if (newStatus === TICKET_STATUS.CLOSED) {
      await this.notificationsClient.sendTicketClosedEmail({
        to: ticket.createdByUser.email,
        username: ticket.createdByUser.username,
        ticketNumber: ticket.ticketNumber,
        title: ticket.title,
      });
    } else {
      await this.notificationsClient.sendTicketStatusChangedEmail({
        to: ticket.createdByUser.email,
        username: ticket.createdByUser.username,
        ticketNumber: ticket.ticketNumber,
        oldStatus: this.toSpanishStatus(previousStatus),
        newStatus: this.toSpanishStatus(newStatus),
        title: ticket.title,
      });
    }

    const freshTicket = await this.getTicketWithUsersOrFail(ticket.id);

    this.logger.log({
      message: `Estado de ticket ${freshTicket.ticketNumber} actualizado a ${freshTicket.status}`,
      service: 'ms-users',
      traceId: null,
    });

    return this.success(200, 'Estado actualizado correctamente', {
      ticket: this.buildTicketResponse(freshTicket),
    });
  }

  async close(payload: TicketsCloseDto): Promise<Record<string, unknown>> {
    // Cierre explícito de ticket, sujeto a permisos y transición permitida.
    const actor = await this.getUserWithRoleOrFail(payload.currentUser.id);
    this.ensureUserIsActive(actor);

    const ticket = await this.getTicketWithUsersOrFail(payload.ticketId);

    if (ticket.status === TICKET_STATUS.CLOSED) {
      this.rpcError(409, 'El ticket ya está cerrado');
    }

    if (!this.isAllowedTransition(ticket.status, TICKET_STATUS.CLOSED)) {
      this.rpcError(
        400,
        'No es posible cerrar el ticket desde su estado actual',
      );
    }

    const isAdmin = this.hasRole(actor, ROLE_NAME.ADMIN);
    const isAssignee = ticket.assignedToUser?.id === actor.id;

    if (!isAdmin && !isAssignee) {
      this.rpcError(403, 'Solo ADMIN o el responsable asignado puede cerrar');
    }

    const previousStatus = ticket.status;
    ticket.status = TICKET_STATUS.CLOSED;
    ticket.closedAt = new Date();

    await this.ticketRepository.save(ticket);

    // Registra métrica de cierre explícito
    const closureTime = new Date().getTime();
    const durationSeconds =
      (closureTime - ticket.createdAt.getTime()) / 1000;
    this.ticketsMetricsService.recordTicketClosed(
      ticket.priority,
      ticket.type,
      'resolved',
    );
    this.ticketsMetricsService.recordTicketResolutionTime(
      durationSeconds,
      ticket.priority,
      ticket.type,
    );
    this.ticketsMetricsService.recordStatusChange(
      previousStatus,
      TICKET_STATUS.CLOSED,
    );

    await this.createComment(ticket, actor, payload.comment);

    await this.createHistory(
      ticket,
      TICKET_HISTORY_EVENT.STATUS_CHANGED,
      actor,
      previousStatus,
      TICKET_STATUS.CLOSED,
      {
        comment: payload.comment,
      },
    );

    await this.createHistory(
      ticket,
      TICKET_HISTORY_EVENT.CLOSED,
      actor,
      previousStatus,
      TICKET_STATUS.CLOSED,
      {
        comment: payload.comment,
      },
    );

    await this.logsService.createLog({
      userId: actor.id,
      action: 'TICKET_CLOSED',
      entity: 'TICKET',
      entityId: String(ticket.id),
      details: {
        ticketNumber: ticket.ticketNumber,
      },
      ...this.getLogMeta(payload),
    });

    await this.notificationsClient.sendTicketClosedEmail({
      to: ticket.createdByUser.email,
      username: ticket.createdByUser.username,
      ticketNumber: ticket.ticketNumber,
      title: ticket.title,
    });

    const freshTicket = await this.getTicketWithUsersOrFail(ticket.id);

    this.logger.log({
      message: `Ticket ${freshTicket.ticketNumber} cerrado exitosamente`,
      service: 'ms-users',
      traceId: null,
    });

    return this.success(200, 'Ticket cerrado correctamente', {
      ticket: this.buildTicketResponse(freshTicket),
    });
  }

  async addComment(
    payload: TicketsAddCommentDto,
  ): Promise<Record<string, unknown>> {
    const actor = await this.getUserWithRoleOrFail(payload.currentUser.id);
    this.ensureUserIsActive(actor);

    const ticket = await this.getTicketWithUsersOrFail(payload.ticketId);
    this.ensureCanReadTicket(actor, ticket);

    if (ticket.status === TICKET_STATUS.CLOSED) {
      this.rpcError(409, 'No se puede comentar un ticket cerrado');
    }

    const comment = await this.createComment(ticket, actor, payload.comment);

    // Registra métrica de comentario agregado
    const userRole = actor.userRoles?.[0]?.role?.name || 'unknown';
    this.ticketsMetricsService.recordCommentAdded(userRole, 'comment');

    await this.createHistory(
      ticket,
      TICKET_HISTORY_EVENT.COMMENT_ADDED,
      actor,
      null,
      null,
      {
        commentId: comment.id,
      },
    );

    await this.logsService.createLog({
      userId: actor.id,
      action: 'TICKET_COMMENT_ADDED',
      entity: 'TICKET',
      entityId: String(ticket.id),
      details: {
        ticketNumber: ticket.ticketNumber,
        commentId: comment.id,
      },
      ...this.getLogMeta(payload),
    });

    return this.success(201, 'Comentario agregado correctamente', {
      comment: this.buildCommentResponse(comment),
    });
  }

  async listComments(
    payload: TicketsListCommentsDto,
  ): Promise<Record<string, unknown>> {
    const actor = await this.getUserWithRoleOrFail(payload.currentUser.id);
    this.ensureUserIsActive(actor);

    const ticket = await this.getTicketWithUsersOrFail(payload.ticketId);
    this.ensureCanReadTicket(actor, ticket);

    const comments = await this.ticketCommentRepository.find({
      where: { ticket: { id: ticket.id } },
      relations: { authorUser: true },
      order: { createdAt: 'ASC' },
    });

    return this.success(200, 'Comentarios obtenidos correctamente', {
      comments: comments.map((comment) => this.buildCommentResponse(comment)),
    });
  }

  async listHistory(
    payload: TicketsListHistoryDto,
  ): Promise<Record<string, unknown>> {
    const actor = await this.getUserWithRoleOrFail(payload.currentUser.id);
    this.ensureUserIsActive(actor);

    const ticket = await this.getTicketWithUsersOrFail(payload.ticketId);
    this.ensureCanReadTicket(actor, ticket);

    const history = await this.ticketHistoryRepository.find({
      where: { ticket: { id: ticket.id } },
      relations: { performedByUser: true },
      order: { createdAt: 'ASC' },
    });

    return this.success(200, 'Historial obtenido correctamente', {
      history: history.map((entry) => ({
        id: entry.id,
        eventType: entry.eventType,
        fromStatus: entry.fromStatus,
        toStatus: entry.toStatus,
        metadata: entry.metadata,
        performedBy: entry.performedByUser
          ? {
              id: entry.performedByUser.id,
              username: entry.performedByUser.username,
            }
          : null,
        createdAt: entry.createdAt,
      })),
    });
  }

  private async getTicketWithUsersOrFail(
    ticketId: number,
  ): Promise<TicketEntity> {
    const ticket = await this.ticketRepository.findOne({
      where: { id: ticketId },
      relations: {
        createdByUser: { userRoles: { role: true } },
        assignedToUser: { userRoles: { role: true } },
      },
    });

    if (!ticket) {
      this.rpcError(404, 'Ticket no encontrado');
    }

    return ticket;
  }

  private async getUserWithRoleOrFail(userId: number): Promise<UserEntity> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { userRoles: { role: true } },
    });

    if (!user) {
      this.rpcError(404, 'Usuario no encontrado');
    }

    return user;
  }

  private async getActiveAdminUsers(): Promise<UserEntity[]> {
    return this.userRepository
      .createQueryBuilder('user')
      .innerJoin('user.userRoles', 'userRole')
      .innerJoin('userRole.role', 'role')
      .where('role.name = :roleName', { roleName: ROLE_NAME.ADMIN })
      .andWhere('user.status = :status', { status: UserStatus.ACTIVE })
      .getMany();
  }

  private ensureUserIsActive(user: UserEntity): void {
    if (user.status !== UserStatus.ACTIVE) {
      this.rpcError(403, 'El usuario debe estar activo');
    }
  }

  private ensureAdmin(user: UserEntity): void {
    if (!this.hasRole(user, ROLE_NAME.ADMIN)) {
      this.rpcError(403, 'Solo ADMIN puede realizar esta operación');
    }
  }

  private ensureCanCreateTicket(user: UserEntity): void {
    if (this.hasRole(user, ROLE_NAME.ADMIN)) {
      this.rpcError(403, 'ADMIN no puede crear tickets');
    }

    if (this.hasRole(user, ROLE_NAME.SERVICE_DESK)) {
      this.rpcError(403, 'SERVICE_DESK no puede crear tickets');
    }
  }

  private async resolveIncidentForTypeOrFail(
    incidentTypeCode: string,
    incidentCode: string,
  ): Promise<TicketIncidentEntity> {
    const incidentType = await this.incidentTypeRepository.findOne({
      where: {
        code: incidentTypeCode,
        isActive: true,
      },
    });

    if (!incidentType) {
      this.rpcError(400, 'Tipo de incidente no soportado');
    }

    const incident = await this.incidentRepository.findOne({
      where: {
        incidentType: { id: incidentType.id },
        code: incidentCode,
        isActive: true,
      },
    });

    if (!incident) {
      this.rpcError(400, 'El incidente no es valido para el tipo seleccionado');
    }

    return incident;
  }

  private ensureCanReadTicket(actor: UserEntity, ticket: TicketEntity): void {
    if (this.hasRole(actor, ROLE_NAME.ADMIN)) {
      return;
    }

    const isCreator = ticket.createdByUser.id === actor.id;
    const isAssignee = ticket.assignedToUser?.id === actor.id;

    if (!isCreator && !isAssignee) {
      this.rpcError(403, 'No tiene permisos para acceder a este ticket');
    }
  }

  private ensureCanUpdateStatus(actor: UserEntity, ticket: TicketEntity): void {
    if (this.hasRole(actor, ROLE_NAME.ADMIN)) {
      return;
    }

    if (ticket.assignedToUser?.id !== actor.id) {
      this.rpcError(
        403,
        'Solo ADMIN o el responsable asignado puede cambiar estado',
      );
    }
  }

  private hasRole(user: UserEntity, roleName: string): boolean {
    return user.userRoles.some(
      (userRole: UserRoleEntity) => userRole.role?.name === roleName,
    );
  }

  private isAllowedTransition(
    currentStatus: TicketStatus,
    newStatus: TicketStatus,
  ): boolean {
    // Mapa de máquina de estados permitida para tickets.
    const allowedMap: Record<TicketStatus, TicketStatus[]> = {
      [TICKET_STATUS.OPEN]: [TICKET_STATUS.IN_PROGRESS],
      [TICKET_STATUS.IN_PROGRESS]: [
        TICKET_STATUS.RESOLVED,
        TICKET_STATUS.CLOSED,
      ],
      [TICKET_STATUS.RESOLVED]: [TICKET_STATUS.CLOSED],
      [TICKET_STATUS.CLOSED]: [],
    };

    return allowedMap[currentStatus].includes(newStatus);
  }

  private generateTicketNumber(id: number, createdAt?: Date | string): string {
    const createdAtDate =
      createdAt instanceof Date
        ? createdAt
        : createdAt
          ? new Date(createdAt)
          : new Date();

    const year = Number.isNaN(createdAtDate.getTime())
      ? new Date().getUTCFullYear()
      : createdAtDate.getUTCFullYear();

    return `TKT-${String(id).padStart(6, '0')}-${year}`;
  }

  private toSpanishPriority(priority: string): string {
    const map: Record<string, string> = {
      HIGH: 'Alta',
      MEDIUM: 'Media',
      LOW: 'Baja',
    };

    return map[priority] ?? priority;
  }

  private async createComment(
    ticket: TicketEntity,
    author: UserEntity,
    commentText: string,
  ): Promise<TicketCommentEntity> {
    return this.ticketCommentRepository.save(
      this.ticketCommentRepository.create({
        ticket,
        authorUser: author,
        comment: commentText.trim(),
      }),
    );
  }

  private async createHistory(
    ticket: TicketEntity,
    eventType: TicketHistoryEvent,
    performedByUser: UserEntity | null,
    fromStatus: TicketStatus | null,
    toStatus: TicketStatus | null,
    metadata: Record<string, unknown> | null,
  ): Promise<void> {
    await this.ticketHistoryRepository.save(
      this.ticketHistoryRepository.create({
        ticket,
        eventType,
        performedByUser,
        fromStatus,
        toStatus,
        metadata,
      }),
    );
  }

  private buildTicketResponse(ticket: TicketEntity): Record<string, unknown> {
    return {
      id: ticket.id,
      ticketNumber: ticket.ticketNumber,
      title: ticket.title,
      description: ticket.description,
      type: ticket.type,
      incident: ticket.incident,
      priority: ticket.priority,
      status: ticket.status,
      createdBy: {
        id: ticket.createdByUser.id,
        username: ticket.createdByUser.username,
        email: ticket.createdByUser.email,
        role: ticket.createdByUser.userRoles[0]?.role?.name ?? null,
      },
      assignedTo: ticket.assignedToUser
        ? {
            id: ticket.assignedToUser.id,
            username: ticket.assignedToUser.username,
            email: ticket.assignedToUser.email,
            role: ticket.assignedToUser.userRoles[0]?.role?.name ?? null,
          }
        : null,
      closedAt: ticket.closedAt,
      createdAt: ticket.createdAt,
      updatedAt: ticket.updatedAt,
    };
  }

  private buildCommentResponse(
    comment: TicketCommentEntity,
  ): Record<string, unknown> {
    return {
      id: comment.id,
      comment: comment.comment,
      author: {
        id: comment.authorUser.id,
        username: comment.authorUser.username,
      },
      createdAt: comment.createdAt,
    };
  }

  private getLogMeta(payload: {
    requestMeta?: { ipAddress?: string; userAgent?: string };
  }): {
    ipAddress?: string;
    userAgent?: string;
  } {
    return {
      ipAddress: payload.requestMeta?.ipAddress,
      userAgent: payload.requestMeta?.userAgent,
    };
  }

  private parseRangeStart(dateText: string): Date {
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateText)) {
      return new Date(`${dateText}T00:00:00.000Z`);
    }

    return new Date(dateText);
  }

  private parseRangeEnd(dateText: string): Date {
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateText)) {
      return new Date(`${dateText}T23:59:59.999Z`);
    }

    return new Date(dateText);
  }

  private toSpanishStatus(status: string): string {
    const map: Record<string, string> = {
      [TICKET_STATUS.OPEN]: 'Abierto',
      [TICKET_STATUS.IN_PROGRESS]: 'En proceso',
      [TICKET_STATUS.RESOLVED]: 'Resuelto',
      [TICKET_STATUS.CLOSED]: 'Cerrado',
    };

    return map[status] ?? status;
  }

  private emitMailNotification(payload: {
    to: string;
    templateKey: string;
    variables: Record<string, string>;
  }): void {
    // Dispatch fire-and-forget al microservicio de notificaciones (NATS event).
    void firstValueFrom(
      this.notificationsMailClient.emit('notifications.email.send', payload),
    );
  }

  private success(
    statusCode: number,
    message: string,
    data?: Record<string, unknown>,
  ): Record<string, unknown> {
    return {
      statusCode,
      message,
      ...(data ? { data } : {}),
    };
  }

  private rpcError(statusCode: number, message: string): never {
    if (statusCode === 404) {
      throw new ResourceNotFoundException(message, { statusCode });
    }

    if (statusCode >= 400 && statusCode < 500) {
      throw new ValidationFailedException(message, { statusCode });
    }

    throw new InternalServerErrorException({
      message,
      statusCode,
    });
  }
}
