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

import { AuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { User } from '../auth/decorators/user.decorator';
import type { CurrentUser } from '../auth/interfaces/current-user.interface';
import { ROLE_NAME } from '../auth/constants/role.constants';
import { mapRpcError } from '../common/utils/rpc-error.util';
import { MS_INVENTORY_SERVICE } from '../config/services';
import {
  CreatePedidoGatewayDto,
  InventoryLogsQueryDto,
  NotificarStockDto,
  TrasladarInventarioDto,
} from './dto/inventory.dto';

@UseGuards(AuthGuard, RolesGuard)
@Controller('inventario')
export class InventoryController {
  constructor(
    @Inject(MS_INVENTORY_SERVICE)
    private readonly msInventoryClient: ClientProxy,
  ) {}

  // ══════════════════════════════════════════════
  //  SUPERVISOR DE INVENTARIO
  // ══════════════════════════════════════════════

  /**
   * Trasladar producto al inventario (ingreso de lote desde calidad).
   * Solo SUPERVISOR_INVENTARIO.
   */
  @Roles(ROLE_NAME.ADMIN, ROLE_NAME.SUPERVISOR_INVENTORY)
  @Post('trasladar')
  trasladar(
    @Body() dto: TrasladarInventarioDto,
    @User() user: CurrentUser,
  ): Promise<Record<string, unknown>> {
    return this.forward('inventario.trasladar', {
      ...dto,
      usuarioId: user.id,
    });
  }

  /**
   * Obtener todos los lotes con estado "Disponible" (stock por lote).
   * El supervisor ve los lotes pendientes de trasladar a inventario.
   * Solo SUPERVISOR_INVENTARIO.
   */
  @Roles(ROLE_NAME.ADMIN, ROLE_NAME.SUPERVISOR_INVENTORY)
  @Get('lotes')
  obtenerLotes(): Promise<Record<string, unknown>> {
    return this.forward('inventario.obtenerLotes', {});
  }

  /**
   * Trasladar un lote de "Disponible" a "Inventariado".
   * Solo SUPERVISOR_INVENTARIO.
   */
  @Roles(ROLE_NAME.ADMIN, ROLE_NAME.SUPERVISOR_INVENTORY)
  @Patch('lotes/:id/trasladar')
  trasladarAInventario(
    @Param('id', ParseIntPipe) id: number,
    @User() user: CurrentUser,
  ): Promise<Record<string, unknown>> {
    return this.forward('inventario.trasladarAInventario', {
      id,
      usuarioId: user.id,
    });
  }

  /**
   * Notificar stock bajo de un producto por email.
   * Solo SUPERVISOR_INVENTARIO.
   */
  @Roles(ROLE_NAME.ADMIN, ROLE_NAME.SUPERVISOR_INVENTORY)
  @Post(':id/notificar')
  notificarStock(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: NotificarStockDto,
    @User() user: CurrentUser,
  ): Promise<Record<string, unknown>> {
    return this.forward('inventario.notificarStock', {
      inventarioId: id,
      usuarioId: user.id,
      email: body.email,
    });
  }

  // ══════════════════════════════════════════════
  //  OPERADOR DE INVENTARIO
  // ══════════════════════════════════════════════

  /**
   * Crear un pedido de distribución.
   * Solo OPERADOR_INVENTARIO.
   */
  @Roles(ROLE_NAME.ADMIN, ROLE_NAME.OPERATOR_INVENTORY)
  @Post('pedidos')
  crearPedido(
    @Body() dto: CreatePedidoGatewayDto,
    @User() user: CurrentUser,
  ): Promise<Record<string, unknown>> {
    return this.forward('inventario.crearPedido', {
      dto,
      usuarioId: user.id,
    });
  }

  /**
   * Enviar un pedido de distribución.
   * Solo OPERADOR_INVENTARIO.
   */
  @Roles(ROLE_NAME.ADMIN, ROLE_NAME.OPERATOR_INVENTORY)
  @Patch('pedidos/:id/enviar')
  enviarPedido(
    @Param('id', ParseIntPipe) id: number,
    @User() user: CurrentUser,
  ): Promise<Record<string, unknown>> {
    return this.forward('inventario.enviarPedido', {
      id,
      usuarioId: user.id,
    });
  }

  /**
   * Finalizar (entregar) un pedido de distribución.
   * Solo OPERADOR_INVENTARIO.
   */
  @Roles(ROLE_NAME.ADMIN, ROLE_NAME.OPERATOR_INVENTORY)
  @Patch('pedidos/:id/finalizar')
  finalizarPedido(
    @Param('id', ParseIntPipe) id: number,
    @User() user: CurrentUser,
  ): Promise<Record<string, unknown>> {
    return this.forward('inventario.finalizarPedido', {
      id,
      usuarioId: user.id,
    });
  }

  // ══════════════════════════════════════════════
  //  ADMIN – Logs de auditoría
  // ══════════════════════════════════════════════

  /**
   * Listar logs de inventario.
   * Solo ADMIN.
   */
  @Roles(ROLE_NAME.ADMIN)
  @Get('logs')
  getLogs(
    @Query() query: InventoryLogsQueryDto,
  ): Promise<Record<string, unknown>> {
    return this.forward('inventario.logs', {
      usuarioId: query.usuarioId,
      fechaInicio: query.fechaInicio,
      fechaFin: query.fechaFin,
      accion: query.accion,
    });
  }

  // ══════════════════════════════════════════════
  //  CONSULTAS COMPARTIDAS (Supervisor + Operador)
  // ══════════════════════════════════════════════

  /**
   * Obtener todo el stock del inventario.
   * Accesible por SUPERVISOR_INVENTARIO y OPERADOR_INVENTARIO.
   */
  @Roles(
    ROLE_NAME.ADMIN,
    ROLE_NAME.SUPERVISOR_INVENTORY,
    ROLE_NAME.OPERATOR_INVENTORY,
  )
  @Get('stock')
  obtenerStock(): Promise<Record<string, unknown>> {
    return this.forward('inventario.obtenerStock', {});
  }

  /**
   * Obtener productos con bajo stock.
   * Accesible por SUPERVISOR_INVENTARIO y OPERADOR_INVENTARIO.
   */
  @Roles(
    ROLE_NAME.ADMIN,
    ROLE_NAME.SUPERVISOR_INVENTORY,
    ROLE_NAME.OPERATOR_INVENTORY,
  )
  @Get('stock/bajo')
  obtenerBajoStock(): Promise<Record<string, unknown>> {
    return this.forward('inventario.bajoStock', {});
  }

  /**
   * Obtener todos los pedidos de distribución.
   * Accesible por SUPERVISOR_INVENTARIO y OPERADOR_INVENTARIO.
   */
  @Roles(
    ROLE_NAME.ADMIN,
    ROLE_NAME.SUPERVISOR_INVENTORY,
    ROLE_NAME.OPERATOR_INVENTORY,
  )
  @Get('pedidos')
  obtenerPedidos(): Promise<Record<string, unknown>> {
    return this.forward('inventario.obtenerPedidos', {});
  }

  /**
   * Obtener un pedido de distribución por ID.
   * Accesible por SUPERVISOR_INVENTARIO y OPERADOR_INVENTARIO.
   */
  @Roles(
    ROLE_NAME.ADMIN,
    ROLE_NAME.SUPERVISOR_INVENTORY,
    ROLE_NAME.OPERATOR_INVENTORY,
  )
  @Get('pedidos/:id')
  obtenerPedido(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<Record<string, unknown>> {
    return this.forward('inventario.obtenerPedido', { id });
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
        this.msInventoryClient.send<Record<string, unknown>>(pattern, payload),
      );
    } catch (error) {
      throw mapRpcError(error, 'Error al comunicarse con ms-inventory');
    }
  }
}
