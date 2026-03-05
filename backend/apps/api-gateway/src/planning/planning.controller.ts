import { Body, Controller, Get, Inject, Param, ParseIntPipe, Patch, Post, Query, // UseGuards
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';

// import { AuthGuard } from '../auth/guards/auth.guard';
// import { RolesGuard } from '../auth/guards/roles.guard';
// import { Roles } from '../auth/decorators/roles.decorator';
// import { User } from '../auth/decorators/user.decorator';
// import type { CurrentUser } from '../auth/interfaces/current-user.interface';
import { mapRpcError } from '../common/utils/rpc-error.util';
import { MS_PLANNING_SERVICE } from '../config/services';
import {
  CreatePlanningOrderDto,
  PlanningLogsQueryDto,
  UpdatePlanningOrderDto,
} from './dto/planning.dto';

// TODO: Descomentar guards y roles cuando se integre auth completa
// @UseGuards(AuthGuard, RolesGuard)
@Controller('planning')
export class PlanningController {
  constructor(
    @Inject(MS_PLANNING_SERVICE)
    private readonly msPlanningClient: ClientProxy,
  ) {}

  // ══════════════════════════════════════════════
  //  JEFE DE PLANIFICACIÓN
  // ══════════════════════════════════════════════

  /**
   * Crear una nueva orden de planificación.
   * Solo JEFE_PLANIFICACION puede crear órdenes.
   */
  // @Roles('JEFE_PLANIFICACION')
  @Post()
  createOrder(
    @Body() dto: CreatePlanningOrderDto,
  ): Promise<Record<string, unknown>> {
    return this.forward('planning.create', {
      dto,
      userId: 1, // TODO: reemplazar por user.id del token
    });
  }

  /**
   * Iniciar modificación de una orden (la pasa a estado "modificando").
   * Solo JEFE_PLANIFICACION.
   */
  // @Roles('JEFE_PLANIFICACION')
  @Patch(':id/modificar')
  startModification(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<Record<string, unknown>> {
    return this.forward('planning.modificar', {
      id,
      userId: 1, // TODO: reemplazar por user.id del token
    });
  }

  /**
   * Guardar los cambios de una orden en modificación.
   * Solo JEFE_PLANIFICACION.
   */
  // @Roles('JEFE_PLANIFICACION')
  @Patch(':id/guardar')
  saveModification(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePlanningOrderDto,
  ): Promise<Record<string, unknown>> {
    return this.forward('planning.guardarModificacion', {
      id,
      dto,
      userId: 1, // TODO: reemplazar por user.id del token
    });
  }

  /**
   * Enviar una orden a producción.
   * Solo JEFE_PLANIFICACION.
   */
  // @Roles('JEFE_PLANIFICACION')
  @Patch(':id/enviar-produccion')
  sendToProduction(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<Record<string, unknown>> {
    return this.forward('planning.enviarProduccion', {
      id,
      userId: 1, // TODO: reemplazar por user.id del token
    });
  }

  // ══════════════════════════════════════════════
  //  ASISTENTE DE PRODUCCIÓN
  // ══════════════════════════════════════════════

  /**
   * Obtener órdenes caducadas.
   * Solo ASISTENTE_PRODUCCION.
   */
  // @Roles('ASISTENTE_PRODUCCION')
  @Get('caducadas')
  getExpiredOrders(): Promise<Record<string, unknown>> {
    return this.forward('planning.caducadas', {});
  }

  /**
   * Generar una nueva orden a partir de una caducada.
   * Solo ASISTENTE_PRODUCCION.
   */
  // @Roles('ASISTENTE_PRODUCCION')
  @Post(':id/generar-nueva')
  generateFromExpired(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<Record<string, unknown>> {
    return this.forward('planning.generarNueva', {
      id,
      usuarioId: 1, // TODO: reemplazar por user.id del token
    });
  }

  /**
   * Eliminar (marcar como eliminada) una orden caducada.
   * Solo ASISTENTE_PRODUCCION.
   */
  // @Roles('ASISTENTE_PRODUCCION')
  @Patch(':id/eliminar')
  deleteOrder(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<Record<string, unknown>> {
    return this.forward('planning.eliminar', {
      id,
      userId: 1, // TODO: reemplazar por user.id del token
    });
  }

  // ══════════════════════════════════════════════
  //  ADMIN – Logs de auditoría
  // ══════════════════════════════════════════════

  /**
   * Listar logs de planificación.
   * Solo ADMIN.
   */
  // @Roles('ADMIN')
  @Get('logs')
  getLogs(
    @Query() query: PlanningLogsQueryDto,
  ): Promise<Record<string, unknown>> {
    return this.forward('planning.logs', {
      usuario: query.usuario,
      fechaInicio: query.fechaInicio,
      fechaFin: query.fechaFin,
      accion: query.accion,
    });
  }

  // ══════════════════════════════════════════════
  //  CONSULTAS COMPARTIDAS (Jefe + Asistente)
  // ══════════════════════════════════════════════

  /**
   * Obtener órdenes creadas.
   * Accesible por JEFE_PLANIFICACION y ASISTENTE_PRODUCCION.
   */
  // @Roles('JEFE_PLANIFICACION', 'ASISTENTE_PRODUCCION')
  @Get('creadas')
  getCreatedOrders(): Promise<Record<string, unknown>> {
    return this.forward('planning.obtenerCreadas', {});
  }

  /**
   * Obtener órdenes activas.
   * Accesible por JEFE_PLANIFICACION y ASISTENTE_PRODUCCION.
   */
  // @Roles('JEFE_PLANIFICACION', 'ASISTENTE_PRODUCCION')
  @Get('activas')
  getActiveOrders(): Promise<Record<string, unknown>> {
    return this.forward('planning.obtenerActivas', {});
  }

  /**
   * Obtener órdenes en producción.
   * Accesible por JEFE_PLANIFICACION y ASISTENTE_PRODUCCION.
   */
  // @Roles('JEFE_PLANIFICACION', 'ASISTENTE_PRODUCCION')
  @Get('en-produccion')
  getInProductionOrders(): Promise<Record<string, unknown>> {
    return this.forward('planning.enProduccion', {});
  }

  /**
   * Obtener una orden por su ID.
   * Accesible por JEFE_PLANIFICACION y ASISTENTE_PRODUCCION.
   */
  // @Roles('JEFE_PLANIFICACION', 'ASISTENTE_PRODUCCION')
  @Get(':id')
  getOrderById(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<Record<string, unknown>> {
    return this.forward('planning.obtenerPorId', { id });
  }

  // ══════════════════════════════════════════════
  //  Helper privado
  // ══════════════════════════════════════════════

  private async forward(
    pattern: string,
    payload: object,
  ): Promise<Record<string, unknown>> {
    try {
      return await firstValueFrom(
        this.msPlanningClient.send<Record<string, unknown>>(pattern, payload),
      );
    } catch (error) {
      throw mapRpcError(error, 'Error al comunicarse con ms-planning');
    }
  }
}
