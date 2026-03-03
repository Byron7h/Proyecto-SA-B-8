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
import { SYSTEM_ROLES } from '../auth/constants/roles.constants';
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

  @Roles(SYSTEM_ROLES.ADMIN, SYSTEM_ROLES.SUPERVISOR_PRODUCCION)
  @Post('formulas')
  createFormula(@Body() payload: CreateFormulaDto) {
    return this.forward({ cmd: 'create_formula' }, payload);
  }

  @Roles(SYSTEM_ROLES.ADMIN, SYSTEM_ROLES.SUPERVISOR_PRODUCCION)
  @Get('formulas')
  getAllFormulas() {
    return this.forward({ cmd: 'get_all_formulas' }, {});
  }

  @Roles(
    SYSTEM_ROLES.ADMIN,
    SYSTEM_ROLES.SUPERVISOR_PRODUCCION,
    SYSTEM_ROLES.ASISTENTE_PLANTA_PRODUCCION,
  )
  @Get('formulas/active')
  getActiveFormulas() {
    return this.forward({ cmd: 'get_active_formulas' }, {});
  }

  @Roles(SYSTEM_ROLES.ADMIN, SYSTEM_ROLES.SUPERVISOR_PRODUCCION)
  @Get('formulas/:id')
  getFormula(@Param('id', ParseIntPipe) id: number) {
    return this.forward({ cmd: 'get_formula' }, { id });
  }

  @Roles(SYSTEM_ROLES.ADMIN, SYSTEM_ROLES.SUPERVISOR_PRODUCCION)
  @Patch('formulas/:id')
  updateFormula(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateData: UpdateFormulaDto,
  ) {
    return this.forward({ cmd: 'update_formula' }, { id, updateData });
  }

  @Roles(SYSTEM_ROLES.ADMIN, SYSTEM_ROLES.SUPERVISOR_PRODUCCION)
  @Delete('formulas/:id')
  deleteFormula(@Param('id', ParseIntPipe) id: number) {
    return this.forward({ cmd: 'delete_formula' }, { id });
  }

  @Roles(
    SYSTEM_ROLES.ADMIN,
    SYSTEM_ROLES.SUPERVISOR_PRODUCCION,
    SYSTEM_ROLES.ASISTENTE_PLANTA_PRODUCCION,
  )
  @Post('lotes')
  createLote(@Body() payload: CreateLoteDto) {
    return this.forward({ cmd: 'create_lote' }, payload);
  }

  @Roles(
    SYSTEM_ROLES.ADMIN,
    SYSTEM_ROLES.SUPERVISOR_PRODUCCION,
    SYSTEM_ROLES.ASISTENTE_PLANTA_PRODUCCION,
  )
  @Get('lotes')
  getVisibleLotes() {
    return this.forward({ cmd: 'get_visible_lotes' }, {});
  }

  @Roles(SYSTEM_ROLES.ADMIN, SYSTEM_ROLES.SUPERVISOR_PRODUCCION)
  @Get('lotes/all')
  getAllLotes() {
    return this.forward({ cmd: 'get_all_lotes' }, {});
  }

  @Roles(
    SYSTEM_ROLES.ADMIN,
    SYSTEM_ROLES.SUPERVISOR_PRODUCCION,
    SYSTEM_ROLES.ASISTENTE_PLANTA_PRODUCCION,
  )
  @Get('lotes/:id')
  getLote(@Param('id', ParseIntPipe) id: number) {
    return this.forward({ cmd: 'get_lote' }, { id });
  }

  @Roles(
    SYSTEM_ROLES.ADMIN,
    SYSTEM_ROLES.SUPERVISOR_PRODUCCION,
    SYSTEM_ROLES.ASISTENTE_PLANTA_PRODUCCION,
  )
  @Patch('lotes/:id')
  updateLote(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateData: UpdateLoteBodyDto,
  ) {
    return this.forward({ cmd: 'update_lote' }, { id, updateData });
  }

  @Roles(SYSTEM_ROLES.ADMIN, SYSTEM_ROLES.SUPERVISOR_PRODUCCION)
  @Patch('lotes/:id/finalizar')
  finalizarLote(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: FinalizarLoteDto,
  ) {
    return this.forward({ cmd: 'finalizar_lote' }, { id, dto });
  }

  @Roles(
    SYSTEM_ROLES.ADMIN,
    SYSTEM_ROLES.SUPERVISOR_PRODUCCION,
    SYSTEM_ROLES.ASISTENTE_PLANTA_PRODUCCION,
  )
  @Delete('lotes/:id')
  deleteLote(@Param('id', ParseIntPipe) id: number) {
    return this.forward({ cmd: 'delete_lote' }, { id });
  }

  @Roles(SYSTEM_ROLES.ADMIN, SYSTEM_ROLES.SUPERVISOR_PRODUCCION)
  @Get('ordenes')
  getOrdenesParaProducir() {
    return this.forward({ cmd: 'get_ordenes_produccion' }, {});
  }

  @Roles(SYSTEM_ROLES.ADMIN, SYSTEM_ROLES.SUPERVISOR_PRODUCCION)
  @Patch('ordenes/iniciar')
  iniciarOrden(@Body() payload: IniciarOrdenDto) {
    return this.forward({ cmd: 'iniciar_orden_produccion' }, payload);
  }

  @Roles(SYSTEM_ROLES.ADMIN, SYSTEM_ROLES.SUPERVISOR_PRODUCCION)
  @Patch('ordenes/finalizar')
  finalizarOrden(@Body() payload: FinalizarOrdenDto) {
    return this.forward({ cmd: 'finalizar_orden_produccion' }, payload);
  }

  @Roles(SYSTEM_ROLES.ADMIN)
  @Get('logs')
  getLogs() {
    return this.forward({ cmd: 'get_logs_produccion' }, {});
  }

  @Roles(SYSTEM_ROLES.ADMIN)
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