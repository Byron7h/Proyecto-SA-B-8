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
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  @MessagePattern('tickets.catalogs')
  listCatalogs() {
    return this.ticketsService.listCatalogs();
  }

  @MessagePattern('tickets.create')
  create(@Payload() payload: TicketsCreateDto) {
    return this.ticketsService.createTicket(payload);
  }

  @MessagePattern('tickets.list.mine')
  listMine(@Payload() payload: TicketsListMineDto) {
    return this.ticketsService.listMine(payload);
  }

  @MessagePattern('tickets.list.admin')
  listAdmin(@Payload() payload: TicketsListAdminDto) {
    return this.ticketsService.listAdmin(payload);
  }

  @MessagePattern('tickets.get.one')
  getOne(@Payload() payload: TicketsGetOneDto) {
    return this.ticketsService.getOne(payload);
  }

  @MessagePattern('tickets.assign')
  assign(@Payload() payload: TicketsAssignDto) {
    return this.ticketsService.assign(payload);
  }

  @MessagePattern('tickets.change.status')
  changeStatus(@Payload() payload: TicketsChangeStatusDto) {
    return this.ticketsService.changeStatus(payload);
  }

  @MessagePattern('tickets.close')
  close(@Payload() payload: TicketsCloseDto) {
    return this.ticketsService.close(payload);
  }

  @MessagePattern('tickets.add.comment')
  addComment(@Payload() payload: TicketsAddCommentDto) {
    return this.ticketsService.addComment(payload);
  }

  @MessagePattern('tickets.list.comments')
  listComments(@Payload() payload: TicketsListCommentsDto) {
    return this.ticketsService.listComments(payload);
  }

  @MessagePattern('tickets.list.history')
  listHistory(@Payload() payload: TicketsListHistoryDto) {
    return this.ticketsService.listHistory(payload);
  }
}
