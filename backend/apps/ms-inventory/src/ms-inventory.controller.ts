import { Controller } from '@nestjs/common';
import { MessagePattern, EventPattern, Payload } from '@nestjs/microservices';
import { InventarioService } from './services/inventario.service';
import { PedidosService } from './services/pedido.service';
import { LogsService } from './services/logs.service';
import { CreatePedidoDto } from './domain/dto/crearPedido.dto';

@Controller()
export class MsInventarioController {
  constructor(
    private readonly inventarioService: InventarioService,
    private readonly pedidosService: PedidosService,
    private readonly logsService: LogsService,
  ) {}

  // Recibe lote liberado — conectará con ms-calidad (via NATS)
  @MessagePattern('inventario.trasladar')
  trasladar(
    @Payload()
    payload: {
      nombreProducto: string;
      tipoProducto: string;
      cantidad: number;
      unidad: string;
      numeroLote: string;
      fechaVencimiento: string;
      usuarioId: number;
    },
  ) {
    return this.inventarioService.trasladar(payload);
  }

  // =====================================================
  // EVENTO: Recibir lote liberado desde ms-quality (fire-and-forget)
  // =====================================================
  // Cuando ms-quality libera un lote (releaseBatch), emite este evento.
  // ms-inventory lo escucha, crea el registro en inventario con:
  //   - estado = "Disponible" (automático en el servicio)
  //   - fecha_ingreso = CURRENT_TIMESTAMP (automático por @CreateDateColumn)
  //
  @EventPattern('inventory.batches.receive')
  recibirLoteDeCalidad(
    @Payload()
    data: {
      nombreProducto: string; // nombre_producto
      tipoProducto: string; // tipo_producto
      cantidad: number; // cantidad
      unidad: string; // unidad
      numeroLote: string; // numero_lote
      fechaVencimiento: string; // fecha_vencimiento (ISO string)
      usuarioId: number; // creado_por
    },
  ) {
    return this.inventarioService.trasladar(data);
  }

  @MessagePattern('inventario.obtenerStock')
  obtenerStock() {
    return this.inventarioService.obtenerStock();
  }

  @MessagePattern('inventario.obtenerLotes')
  obtenerLotes() {
    return this.inventarioService.obtenerLotes();
  }

  @MessagePattern('inventario.trasladarAInventario')
  trasladarAInventario(@Payload() payload: { id: number; usuarioId: number }) {
    return this.inventarioService.trasladarAInventario(
      payload.id,
      payload.usuarioId,
    );
  }

  @MessagePattern('inventario.bajoStock')
  obtenerBajoStock() {
    return this.inventarioService.obtenerBajoStock();
  }

  // Obtiene correo del jefe de planificacion — conectará con ms-autenticacion (via NATS)
  @MessagePattern('inventario.notificarStock')
  notificarStock(
    @Payload()
    payload: {
      inventarioId: number;
      usuarioId: number;
      email?: string;
    },
  ) {
    return this.inventarioService.notificarStock(
      payload.inventarioId,
      payload.usuarioId,
      payload.email,
    );
  }

  @MessagePattern('inventario.crearPedido')
  crearPedido(@Payload() payload: { dto: CreatePedidoDto; usuarioId: number }) {
    return this.pedidosService.crear(payload.dto, payload.usuarioId);
  }

  @MessagePattern('inventario.obtenerPedidos')
  obtenerPedidos() {
    return this.pedidosService.obtenerTodos();
  }

  @MessagePattern('inventario.obtenerPedido')
  obtenerPedido(@Payload() payload: { id: number }) {
    return this.pedidosService.obtenerPorId(payload.id);
  }

  @MessagePattern('inventario.enviarPedido')
  enviarPedido(@Payload() payload: { id: number; usuarioId: number }) {
    return this.pedidosService.enviar(payload.id, payload.usuarioId);
  }

  @MessagePattern('inventario.finalizarPedido')
  finalizarPedido(@Payload() payload: { id: number; usuarioId: number }) {
    return this.pedidosService.finalizar(payload.id, payload.usuarioId);
  }

  @MessagePattern('inventario.logs')
  obtenerLogs(
    @Payload()
    payload: {
      usuarioId?: number;
      fechaInicio?: string;
      fechaFin?: string;
      accion?: string;
    },
  ) {
    return this.logsService.obtenerLogs(payload);
  }
}
