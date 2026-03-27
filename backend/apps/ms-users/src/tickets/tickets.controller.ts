import { Controller } from '@nestjs/common';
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
  constructor(private readonly ticketsService: TicketsService) {}

  @MessagePattern('tickets.catalogs')
  /** Retorna catálogo de tipos/incidentes activos para formularios. */
  listCatalogs() {
    return this.ticketsService.listCatalogs();
  }

  @MessagePattern('tickets.create')
  /** Crea un ticket nuevo con prioridad derivada del incidente. */
  create(@Payload() payload: TicketsCreateDto) {
    return this.ticketsService.createTicket(payload);
  }

  @MessagePattern('tickets.list.mine')
  /** Lista tickets visibles para el usuario autenticado. */
  listMine(@Payload() payload: TicketsListMineDto) {
    return this.ticketsService.listMine(payload);
  }

  @MessagePattern('tickets.list.admin')
  /** Lista global administrativa de tickets con filtros. */
  listAdmin(@Payload() payload: TicketsListAdminDto) {
    return this.ticketsService.listAdmin(payload);
  }

  @MessagePattern('tickets.get.one')
  /** Obtiene detalle de un ticket puntual. */
  getOne(@Payload() payload: TicketsGetOneDto) {
    return this.ticketsService.getOne(payload);
  }

  @MessagePattern('tickets.assign')
  /** Asigna ticket a usuario Service Desk. */
  assign(@Payload() payload: TicketsAssignDto) {
    return this.ticketsService.assign(payload);
  }

  @MessagePattern('tickets.change.status')
  /** Cambia estado respetando transiciones válidas. */
  changeStatus(@Payload() payload: TicketsChangeStatusDto) {
    return this.ticketsService.changeStatus(payload);
  }

  @MessagePattern('tickets.close')
  /** Cierra ticket por operación explícita. */
  close(@Payload() payload: TicketsCloseDto) {
    return this.ticketsService.close(payload);
  }

  @MessagePattern('tickets.add.comment')
  /** Agrega comentario de seguimiento al ticket. */
  addComment(@Payload() payload: TicketsAddCommentDto) {
    return this.ticketsService.addComment(payload);
  }

  @MessagePattern('tickets.list.comments')
  /** Lista comentarios asociados al ticket. */
  listComments(@Payload() payload: TicketsListCommentsDto) {
    return this.ticketsService.listComments(payload);
  }

  @MessagePattern('tickets.list.history')
  /** Lista historial de eventos del ticket. */
  listHistory(@Payload() payload: TicketsListHistoryDto) {
    return this.ticketsService.listHistory(payload);
  }
}
