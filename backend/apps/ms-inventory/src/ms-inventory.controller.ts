import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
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
  trasladar(@Payload() payload: {
    nombreProducto: string;
    tipoProducto: string;
    cantidad: number;
    unidad: string;
    numeroLote: string;
    fechaVencimiento: string;
    usuarioId: number;
  }) {
    return this.inventarioService.trasladar(payload);
  }

  @MessagePattern('inventario.obtenerStock')
  obtenerStock() {
    return this.inventarioService.obtenerStock();
  }

  @MessagePattern('inventario.bajoStock')
  obtenerBajoStock() {
    return this.inventarioService.obtenerBajoStock();
  }

  // Obtiene correo del jefe de planificacion — conectará con ms-autenticacion (via NATS)
  @MessagePattern('inventario.notificarStock')
  notificarStock(@Payload() payload: { inventarioId: number; usuarioId: number }) {
    return this.inventarioService.notificarStock(payload.inventarioId, payload.usuarioId);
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
  obtenerLogs(@Payload() payload: {
    usuarioId?: number;
    fechaInicio?: string;
    fechaFin?: string;
    accion?: string;
  }) {
    return this.logsService.obtenerLogs(payload);
  }
}