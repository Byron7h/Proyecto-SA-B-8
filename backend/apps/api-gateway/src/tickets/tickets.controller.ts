import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { Roles } from '../auth/decorators/roles.decorator';
import { User } from '../auth/decorators/user.decorator';
import { ROLE_NAME } from '../auth/constants/role.constants';
import { AuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import type { CurrentUser } from '../auth/interfaces/current-user.interface';
import { RequestMeta } from '../common/decorators/request-meta.decorator';
import type { RequestMeta as RequestMetaType } from '../common/utils/request-meta.util';
import { mapRpcError } from '../common/utils/rpc-error.util';
import { MS_USERS_SERVICE } from '../config/services';
import {
  TicketsAddCommentDto,
  TicketsAssignDto,
  TicketsChangeStatusDto,
  TicketsCloseDto,
  TicketsCreateDto,
  TicketsListAdminDto,
  TicketsListMineDto,
} from './dto/tickets.dto';

@UseGuards(AuthGuard, RolesGuard)
@Controller('tickets')
/**
 * Controlador HTTP de tickets en API Gateway.
 * Valida/authz y reenvía comandos/consultas a ms-users por NATS.
 */
export class TicketsController {
  constructor(
    @Inject(MS_USERS_SERVICE)
    private readonly msUsersClient: ClientProxy,
  ) {}

  @Get('catalogs')
  /** Obtiene catálogos de tipos e incidentes para formularios. */
  listCatalogs(): Promise<Record<string, unknown>> {
    return this.forward('tickets.catalogs', {});
  }

  @Post()
  /** Crea un ticket nuevo en ms-users. */
  create(
    @Body() payload: TicketsCreateDto,
    @User() user: CurrentUser,
    @RequestMeta() requestMeta: RequestMetaType,
  ): Promise<Record<string, unknown>> {
    return this.forward('tickets.create', {
      ...payload,
      currentUser: this.toActor(user),
      requestMeta,
    });
  }

  @Get('me')
  /** Lista tickets visibles para el usuario autenticado. */
  listMine(
    @Query() query: TicketsListMineDto,
    @User() user: CurrentUser,
  ): Promise<Record<string, unknown>> {
    return this.forward('tickets.list.mine', {
      ...query,
      currentUser: this.toActor(user),
    });
  }

  @Roles(ROLE_NAME.ADMIN)
  @Get('admin')
  /** Lista administrativa global de tickets con filtros. */
  listAdmin(
    @Query() query: TicketsListAdminDto,
    @User() user: CurrentUser,
  ): Promise<Record<string, unknown>> {
    return this.forward('tickets.list.admin', {
      ...query,
      currentUser: this.toActor(user),
    });
  }

  @Get(':id')
  /** Obtiene el detalle de un ticket por ID. */
  getOne(
    @Param('id', ParseIntPipe) ticketId: number,
    @User() user: CurrentUser,
  ): Promise<Record<string, unknown>> {
    return this.forward('tickets.get.one', {
      ticketId,
      currentUser: this.toActor(user),
    });
  }

  @Roles(ROLE_NAME.ADMIN)
  @Patch(':id/assign')
  /** Asigna ticket a un responsable Service Desk. */
  assign(
    @Param('id', ParseIntPipe) ticketId: number,
    @Body() payload: TicketsAssignDto,
    @User() user: CurrentUser,
    @RequestMeta() requestMeta: RequestMetaType,
  ): Promise<Record<string, unknown>> {
    return this.forward('tickets.assign', {
      ticketId,
      ...payload,
      currentUser: this.toActor(user),
      requestMeta,
    });
  }

  @Patch(':id/status')
  /** Cambia estado de ticket según transiciones permitidas. */
  changeStatus(
    @Param('id', ParseIntPipe) ticketId: number,
    @Body() payload: TicketsChangeStatusDto,
    @User() user: CurrentUser,
    @RequestMeta() requestMeta: RequestMetaType,
  ): Promise<Record<string, unknown>> {
    return this.forward('tickets.change.status', {
      ticketId,
      ...payload,
      currentUser: this.toActor(user),
      requestMeta,
    });
  }

  @Patch(':id/close')
  /** Cierra ticket de forma explícita. */
  close(
    @Param('id', ParseIntPipe) ticketId: number,
    @Body() payload: TicketsCloseDto,
    @User() user: CurrentUser,
    @RequestMeta() requestMeta: RequestMetaType,
  ): Promise<Record<string, unknown>> {
    return this.forward('tickets.close', {
      ticketId,
      ...payload,
      currentUser: this.toActor(user),
      requestMeta,
    });
  }

  @Post(':id/comments')
  /** Agrega comentario al ticket. */
  addComment(
    @Param('id', ParseIntPipe) ticketId: number,
    @Body() payload: TicketsAddCommentDto,
    @User() user: CurrentUser,
    @RequestMeta() requestMeta: RequestMetaType,
  ): Promise<Record<string, unknown>> {
    return this.forward('tickets.add.comment', {
      ticketId,
      ...payload,
      currentUser: this.toActor(user),
      requestMeta,
    });
  }

  @Get(':id/comments')
  /** Lista comentarios del ticket. */
  listComments(
    @Param('id', ParseIntPipe) ticketId: number,
    @User() user: CurrentUser,
  ): Promise<Record<string, unknown>> {
    return this.forward('tickets.list.comments', {
      ticketId,
      currentUser: this.toActor(user),
    });
  }

  @Get(':id/history')
  /** Lista historial de eventos del ticket. */
  listHistory(
    @Param('id', ParseIntPipe) ticketId: number,
    @User() user: CurrentUser,
  ): Promise<Record<string, unknown>> {
    return this.forward('tickets.list.history', {
      ticketId,
      currentUser: this.toActor(user),
    });
  }

  private toActor(user: CurrentUser): { id: number; rol: string } {
    // Normaliza el actor para el contrato interno con ms-users.
    return {
      id: user.id,
      rol: user.rol,
    };
  }

  private async forward(
    pattern: string,
    payload: object,
  ): Promise<Record<string, unknown>> {
    // Encapsula el envío RPC por NATS y traduce errores al formato HTTP del gateway.
    try {
      return await firstValueFrom(
        this.msUsersClient.send<Record<string, unknown>>(pattern, payload),
      );
    } catch (error) {
      throw mapRpcError(error, 'Error al comunicarse con ms-users');
    }
  }
}
