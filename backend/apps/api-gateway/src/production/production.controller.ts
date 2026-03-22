import {
  Body,
  Controller,
  Delete,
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
import { mapRpcError } from '../common/utils/rpc-error.util';
import { MS_PRODUCTION_SERVICE } from '../config/services';
import { AuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { User } from '../auth/decorators/user.decorator';
import type { CurrentUser } from '../auth/interfaces/current-user.interface';
import { ROLE_NAME } from '../auth/constants/role.constants';
import {
  CreateFormulaDto,
  CreateLoteDto,
  FinalizarLoteDto,
  FinalizarOrdenDto,
  IniciarOrdenDto,
  LogsByModuloDto,
  UpdateFormulaDto,
  UpdateLoteBodyDto,
} from './dto/production.dto';

@Controller('production')
@UseGuards(AuthGuard, RolesGuard)
export class ProductionController {
  constructor(
    @Inject(MS_PRODUCTION_SERVICE)
    private readonly msProductionClient: ClientProxy,
  ) {}

  @Roles(ROLE_NAME.ADMIN, ROLE_NAME.SUPERVISOR_PRODUCTION)
  @Post('formulas')
  createFormula(@Body() payload: CreateFormulaDto, @User() user: CurrentUser) {
    return this.forward({ cmd: 'create_formula' }, {
      ...payload,
      usuarioId: user.id,
      usuarioNombre: user.username,
    });
  }

  @Roles(ROLE_NAME.ADMIN, ROLE_NAME.SUPERVISOR_PRODUCTION)
  @Get('formulas')
  getAllFormulas() {
    return this.forward({ cmd: 'get_all_formulas' }, {});
  }

  @Roles(
    ROLE_NAME.ADMIN,
    ROLE_NAME.SUPERVISOR_PRODUCTION,
    ROLE_NAME.ASSISTANT_PRODUCTION,
  )
  @Get('formulas/active')
  getActiveFormulas() {
    return this.forward({ cmd: 'get_active_formulas' }, {});
  }

  @Roles(ROLE_NAME.ADMIN, ROLE_NAME.SUPERVISOR_PRODUCTION)
  @Get('formulas/:id')
  getFormula(@Param('id', ParseIntPipe) id: number) {
    return this.forward({ cmd: 'get_formula' }, { id });
  }

  @Roles(ROLE_NAME.ADMIN, ROLE_NAME.SUPERVISOR_PRODUCTION)
  @Patch('formulas/:id')
  updateFormula(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateData: UpdateFormulaDto,
    @User() user: CurrentUser,
  ) {
    return this.forward({ cmd: 'update_formula' }, {
      id,
      updateData,
      usuarioId: user.id,
      usuarioNombre: user.username,
    });
  }

  @Roles(ROLE_NAME.ADMIN, ROLE_NAME.SUPERVISOR_PRODUCTION)
  @Delete('formulas/:id')
  deleteFormula(@Param('id', ParseIntPipe) id: number, @User() user: CurrentUser) {
    return this.forward({ cmd: 'delete_formula' }, {
      id,
      usuarioId: user.id,
      usuarioNombre: user.username,
    });
  }

  @Roles(
    ROLE_NAME.ADMIN,
    ROLE_NAME.SUPERVISOR_PRODUCTION,
    ROLE_NAME.ASSISTANT_PRODUCTION,
  )
  @Post('lotes')
  createLote(@Body() payload: CreateLoteDto, @User() user: CurrentUser) {
    return this.forward({ cmd: 'create_lote' }, {
      ...payload,
      usuarioId: user.id,
      usuarioNombre: user.username,
    });
  }

  @Roles(
    ROLE_NAME.ADMIN,
    ROLE_NAME.SUPERVISOR_PRODUCTION,
    ROLE_NAME.ASSISTANT_PRODUCTION,
  )
  @Get('lotes')
  getVisibleLotes() {
    return this.forward({ cmd: 'get_visible_lotes' }, {});
  }

  @Roles(ROLE_NAME.ADMIN, ROLE_NAME.SUPERVISOR_PRODUCTION)
  @Get('lotes/all')
  getAllLotes() {
    return this.forward({ cmd: 'get_all_lotes' }, {});
  }

  @Roles(
    ROLE_NAME.ADMIN,
    ROLE_NAME.SUPERVISOR_PRODUCTION,
    ROLE_NAME.ASSISTANT_PRODUCTION,
  )
  @Get('lotes/:id')
  getLote(@Param('id', ParseIntPipe) id: number) {
    return this.forward({ cmd: 'get_lote' }, { id });
  }

  @Roles(
    ROLE_NAME.ADMIN,
    ROLE_NAME.SUPERVISOR_PRODUCTION,
    ROLE_NAME.ASSISTANT_PRODUCTION,
  )
  @Patch('lotes/:id')
  updateLote(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateData: UpdateLoteBodyDto,
    @User() user: CurrentUser,
  ) {
    return this.forward({ cmd: 'update_lote' }, {
      id,
      updateData,
      usuarioId: user.id,
      usuarioNombre: user.username,
    });
  }

  @Roles(ROLE_NAME.ADMIN, ROLE_NAME.SUPERVISOR_PRODUCTION)
  @Patch('lotes/:id/finalizar')
  finalizarLote(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: FinalizarLoteDto,
    @User() user: CurrentUser,
  ) {
    return this.forward({ cmd: 'finalizar_lote' }, {
      id,
      dto,
      usuarioId: user.id,
      usuarioNombre: user.username,
    });
  }

  @Roles(ROLE_NAME.ADMIN, ROLE_NAME.SUPERVISOR_PRODUCTION)
  @Delete('lotes/:id')
  deleteLote(@Param('id', ParseIntPipe) id: number, @User() user: CurrentUser) {
    return this.forward({ cmd: 'delete_lote' }, {
      id,
      usuarioId: user.id,
      usuarioNombre: user.username,
    });
  }

  @Roles(ROLE_NAME.ADMIN, ROLE_NAME.SUPERVISOR_PRODUCTION)
  @Get('ordenes')
  getOrdenesParaProducir() {
    return this.forward({ cmd: 'get_ordenes_produccion' }, {});
  }

  @Roles(
    ROLE_NAME.ADMIN,
    ROLE_NAME.SUPERVISOR_PRODUCTION,
    ROLE_NAME.ASSISTANT_PRODUCTION,
  )
  @Get('ordenes/disponibles-lote')
  getOrdenesDisponiblesParaLote() {
    return this.forward({ cmd: 'get_ordenes_disponibles_para_lote' }, {});
  }

  @Roles(ROLE_NAME.ADMIN, ROLE_NAME.SUPERVISOR_PRODUCTION)
  @Patch('ordenes/iniciar')
  iniciarOrden(@Body() payload: IniciarOrdenDto, @User() user: CurrentUser) {
    return this.forward({ cmd: 'iniciar_orden_produccion' }, {
      ...payload,
      usuarioId: user.id,
      usuarioNombre: user.username,
    });
  }

  @Roles(ROLE_NAME.ADMIN, ROLE_NAME.SUPERVISOR_PRODUCTION)
  @Patch('ordenes/finalizar')
  finalizarOrden(@Body() payload: FinalizarOrdenDto, @User() user: CurrentUser) {
    return this.forward({ cmd: 'finalizar_orden_produccion' }, {
      ...payload,
      usuarioId: user.id,
      usuarioNombre: user.username,
    });
  }

  @Roles(ROLE_NAME.ADMIN)
  @Get('logs')
  getLogs() {
    return this.forward({ cmd: 'get_logs_produccion' }, {});
  }

  @Roles(ROLE_NAME.ADMIN)
  @Get('logs/by-modulo')
  getLogsByModulo(@Query() query: LogsByModuloDto) {
    return this.forward({ cmd: 'get_logs_by_modulo' }, query);
  }

  private async forward(pattern: object, payload: object) {
    try {
      return await firstValueFrom(
        this.msProductionClient.send<Record<string, unknown>>(pattern, payload),
      );
    } catch (error) {
      throw mapRpcError(error, 'Error al comunicarse con ms-production');
    }
  }
}