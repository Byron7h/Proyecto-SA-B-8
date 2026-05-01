import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { TicketsService } from './tickets.service';
import { TicketsCreateDto } from './dto/create-ticket.dto';
import { TicketsListMineDto } from './dto/list-my-tickets.dto';
import { TicketsListAdminDto } from './dto/list-admin-tickets.dto';
import { TicketsGetOneDto } from './dto/get-ticket.dto';
import { TicketsAssignDto } from './dto/assign-ticket.dto';
import { TicketsChangeStatusDto } from './dto/change-ticket-status.dto';
import { TicketsCloseDto } from './dto/close-ticket.dto';
import { TicketsAddCommentDto } from './dto/add-ticket-comment.dto';
import { TicketsListCommentsDto } from './dto/list-ticket-comments.dto';
import { TicketsListHistoryDto } from './dto/list-ticket-history.dto';

@Controller('tickets')
/**
 * Controlador NATS del módulo de tickets.
 * Expone patterns de consulta y comandos hacia TicketsService.
 */
export class TicketsController {
  private readonly logger = new Logger(TicketsController.name);
  private readonly serviceName = 'ms-users';

  constructor(private readonly ticketsService: TicketsService) {}

  // Extrae traceId si viene en el payload para correlacion futura.
  private extractTraceId(payload: unknown): string | null {
    if (!payload || typeof payload !== 'object') {
      return null;
    }

    if (!('traceId' in payload)) {
      return null;
    }

    const traceId = (payload as { traceId?: unknown }).traceId;
    return typeof traceId === 'string' && traceId.length > 0 ? traceId : null;
  }

  // Wrapper comun de observabilidad en todos los patterns de tickets.
  private async handleNatsRequest<T>(
    pattern: string,
    payload: unknown,
    handler: () => Promise<T> | T,
  ): Promise<T> {
    const traceId = this.extractTraceId(payload);

    // INFO: solicitud recibida.
    this.logger.log({
      message: `Solicitud recibida: ${pattern}`,
      service: this.serviceName,
      traceId,
    });

    try {
      const result = await handler();

      // INFO: solicitud completada.
      this.logger.log({
        message: `Solicitud completada exitosamente: ${pattern}`,
        service: this.serviceName,
        traceId,
      });

      return result;
    } catch (error) {
      // ERROR: fallo de procesamiento.
      this.logger.error({
        message: `Error al procesar solicitud: ${pattern}`,
        service: this.serviceName,
        traceId,
        error: error instanceof Error ? error.message : String(error),
      });

      // DEBUG: stack tecnico de diagnostico.
      this.logger.debug({
        message: `Stack trace para ${pattern}`,
        service: this.serviceName,
        traceId,
        stack: error instanceof Error ? error.stack : String(error),
      });

      throw error;
    }
  }

  @MessagePattern('tickets.catalogs')
  /** Retorna catálogo de tipos/incidentes activos para formularios. */
  listCatalogs() {
    return this.handleNatsRequest('tickets.catalogs', null, () =>
      this.ticketsService.listCatalogs(),
    );
  }

  @MessagePattern('tickets.create')
  /** Crea un ticket nuevo con prioridad derivada del incidente. */
  create(@Payload() payload: TicketsCreateDto) {
    return this.handleNatsRequest('tickets.create', payload, () =>
      this.ticketsService.createTicket(payload),
    );
  }

  @MessagePattern('tickets.list.mine')
  /** Lista tickets visibles para el usuario autenticado. */
  listMine(@Payload() payload: TicketsListMineDto) {
    return this.handleNatsRequest('tickets.list.mine', payload, () =>
      this.ticketsService.listMine(payload),
    );
  }

  @MessagePattern('tickets.list.admin')
  /** Lista global administrativa de tickets con filtros. */
  listAdmin(@Payload() payload: TicketsListAdminDto) {
    return this.handleNatsRequest('tickets.list.admin', payload, () =>
      this.ticketsService.listAdmin(payload),
    );
  }

  @MessagePattern('tickets.get.one')
  /** Obtiene detalle de un ticket puntual. */
  getOne(@Payload() payload: TicketsGetOneDto) {
    return this.handleNatsRequest('tickets.get.one', payload, () =>
      this.ticketsService.getOne(payload),
    );
  }

  @MessagePattern('tickets.assign')
  /** Asigna ticket a usuario Service Desk. */
  assign(@Payload() payload: TicketsAssignDto) {
    return this.handleNatsRequest('tickets.assign', payload, () =>
      this.ticketsService.assign(payload),
    );
  }

  @MessagePattern('tickets.change.status')
  /** Cambia estado respetando transiciones válidas. */
  changeStatus(@Payload() payload: TicketsChangeStatusDto) {
    return this.handleNatsRequest('tickets.change.status', payload, () =>
      this.ticketsService.changeStatus(payload),
    );
  }

  @MessagePattern('tickets.close')
  /** Cierra ticket por operación explícita. */
  close(@Payload() payload: TicketsCloseDto) {
    return this.handleNatsRequest('tickets.close', payload, () =>
      this.ticketsService.close(payload),
    );
  }

  @MessagePattern('tickets.add.comment')
  /** Agrega comentario de seguimiento al ticket. */
  addComment(@Payload() payload: TicketsAddCommentDto) {
    return this.handleNatsRequest('tickets.add.comment', payload, () =>
      this.ticketsService.addComment(payload),
    );
  }

  @MessagePattern('tickets.list.comments')
  /** Lista comentarios asociados al ticket. */
  listComments(@Payload() payload: TicketsListCommentsDto) {
    return this.handleNatsRequest('tickets.list.comments', payload, () =>
      this.ticketsService.listComments(payload),
    );
  }

  @MessagePattern('tickets.list.history')
  /** Lista historial de eventos del ticket. */
  listHistory(@Payload() payload: TicketsListHistoryDto) {
    return this.handleNatsRequest('tickets.list.history', payload, () =>
      this.ticketsService.listHistory(payload),
    );
  }
}
