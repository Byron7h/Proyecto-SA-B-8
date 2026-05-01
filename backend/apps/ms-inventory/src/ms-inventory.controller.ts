import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, EventPattern, Payload } from '@nestjs/microservices';
import { InventarioService } from './services/inventario.service';
import { PedidosService } from './services/pedido.service';
import { LogsService } from './services/logs.service';
import { CreatePedidoDto } from './domain/dto/crearPedido.dto';
import { CatalogoService } from './services/catalogo.service';
import { CarritoService } from './services/carrito.service';
import {
  AddCarritoItemDto,
  CheckoutCarritoDto,
  UpdateCarritoItemDto,
} from './domain/dto/ecommerce.dto';

@Controller()
export class MsInventarioController {
  private readonly logger = new Logger(MsInventarioController.name);
  private readonly serviceName = 'ms-inventory';

  constructor(
    private readonly inventarioService: InventarioService,
    private readonly pedidosService: PedidosService,
    private readonly logsService: LogsService,
    private readonly catalogoService: CatalogoService,
    private readonly carritoService: CarritoService,
  ) {}

  private extractTraceId(payload: unknown): string | null {
    // El traceId es opcional en payloads actuales, pero siempre normalizamos el campo.
    if (!payload || typeof payload !== 'object') {
      return null;
    }

    if (!('traceId' in payload)) {
      return null;
    }

    const traceId = (payload as { traceId?: unknown }).traceId;
    return typeof traceId === 'string' && traceId.length > 0 ? traceId : null;
  }

  private async handleNatsRequest<T>(
    pattern: string,
    payload: unknown,
    handler: () => Promise<T> | T,
  ): Promise<T> {
    // Unifica trazabilidad para todos los handlers NATS con el mismo formato.
    // Flujo estandar: recibida(info) -> completada(info) | fallida(error + debug).
    const traceId = this.extractTraceId(payload);

    this.logger.log({
      message: `Solicitud recibida: ${pattern}`,
      service: this.serviceName,
      traceId,
    });

    try {
      const result = await handler();

      this.logger.log({
        message: `Solicitud completada exitosamente: ${pattern}`,
        service: this.serviceName,
        traceId,
      });

      return result;
    } catch (error) {
      // El error se vuelve a lanzar para que el filtro global construya la respuesta final.
      this.logger.error({
        message: `Error al procesar solicitud: ${pattern}`,
        service: this.serviceName,
        traceId,
        error: error instanceof Error ? error.message : String(error),
      });

      this.logger.debug({
        message: `Stack trace para ${pattern}`,
        service: this.serviceName,
        traceId,
        stack: error instanceof Error ? error.stack : String(error),
      });

      throw error;
    }
  }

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
    return this.handleNatsRequest('inventario.trasladar', payload, () =>
      this.inventarioService.trasladar(payload),
    );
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
    return this.handleNatsRequest('inventory.batches.receive', data, () =>
      this.inventarioService.trasladar(data),
    );
  }

  @MessagePattern('inventario.obtenerStock')
  obtenerStock() {
    return this.handleNatsRequest('inventario.obtenerStock', null, () =>
      this.inventarioService.obtenerStock(),
    );
  }

  @MessagePattern('inventario.obtenerLotes')
  obtenerLotes() {
    return this.handleNatsRequest('inventario.obtenerLotes', null, () =>
      this.inventarioService.obtenerLotes(),
    );
  }

  @MessagePattern('inventario.trasladarAInventario')
  trasladarAInventario(
    @Payload() payload: { id: number; precio_base: number; usuarioId: number },
  ) {
    return this.handleNatsRequest(
      'inventario.trasladarAInventario',
      payload,
      () =>
        this.inventarioService.trasladarAInventario(
          payload.id,
          payload.precio_base,
          payload.usuarioId,
        ),
    );
  }

  @MessagePattern('inventario.bajoStock')
  obtenerBajoStock() {
    return this.handleNatsRequest('inventario.bajoStock', null, () =>
      this.inventarioService.obtenerBajoStock(),
    );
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
    return this.handleNatsRequest('inventario.notificarStock', payload, () =>
      this.inventarioService.notificarStock(
        payload.inventarioId,
        payload.usuarioId,
        payload.email,
      ),
    );
  }

  @MessagePattern('inventario.crearPedido')
  crearPedido(@Payload() payload: { dto: CreatePedidoDto; usuarioId: number }) {
    return this.handleNatsRequest('inventario.crearPedido', payload, () =>
      this.pedidosService.crear(payload.dto, payload.usuarioId),
    );
  }

  @MessagePattern('inventario.obtenerPedidos')
  obtenerPedidos() {
    return this.handleNatsRequest('inventario.obtenerPedidos', null, () =>
      this.pedidosService.obtenerTodos(),
    );
  }

  @MessagePattern('inventario.obtenerPedido')
  obtenerPedido(@Payload() payload: { id: number }) {
    return this.handleNatsRequest('inventario.obtenerPedido', payload, () =>
      this.pedidosService.obtenerPorId(payload.id),
    );
  }

  @MessagePattern('inventario.enviarPedido')
  enviarPedido(@Payload() payload: { id: number; usuarioId: number }) {
    return this.handleNatsRequest('inventario.enviarPedido', payload, () =>
      this.pedidosService.enviar(payload.id, payload.usuarioId),
    );
  }

  @MessagePattern('inventario.finalizarPedido')
  finalizarPedido(@Payload() payload: { id: number; usuarioId: number }) {
    return this.handleNatsRequest('inventario.finalizarPedido', payload, () =>
      this.pedidosService.finalizar(payload.id, payload.usuarioId),
    );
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
    return this.handleNatsRequest('inventario.logs', payload, () =>
      this.logsService.obtenerLogs(payload),
    );
  }

  @MessagePattern('inventario.catalogo')
  obtenerCatalogo(@Payload() payload: { tipo?: string; q?: string }) {
    return this.handleNatsRequest('inventario.catalogo', payload, () =>
      this.catalogoService.obtenerCatalogo(payload ?? {}),
    );
  }

  @MessagePattern('inventario.catalogo.tipos')
  obtenerTiposCatalogo() {
    return this.handleNatsRequest('inventario.catalogo.tipos', null, () =>
      this.catalogoService.obtenerTiposProducto(),
    );
  }

  @MessagePattern('inventario.carrito.obtener')
  obtenerCarrito(@Payload() payload: { clienteId: number }) {
    return this.handleNatsRequest('inventario.carrito.obtener', payload, () =>
      this.carritoService.obtenerCarrito(payload.clienteId),
    );
  }

  @MessagePattern('inventario.carrito.agregarItem')
  agregarItemCarrito(
    @Payload()
    payload: {
      clienteId: number;
      usuarioId: number;
      dto: AddCarritoItemDto;
    },
  ) {
    return this.handleNatsRequest(
      'inventario.carrito.agregarItem',
      payload,
      () =>
        this.carritoService.agregarItem(
          payload.clienteId,
          payload.usuarioId,
          payload.dto,
        ),
    );
  }

  @MessagePattern('inventario.carrito.actualizarItem')
  actualizarItemCarrito(
    @Payload()
    payload: {
      clienteId: number;
      usuarioId: number;
      itemId: number;
      dto: UpdateCarritoItemDto;
    },
  ) {
    return this.handleNatsRequest(
      'inventario.carrito.actualizarItem',
      payload,
      () =>
        this.carritoService.actualizarItem(
          payload.clienteId,
          payload.usuarioId,
          payload.itemId,
          payload.dto,
        ),
    );
  }

  @MessagePattern('inventario.carrito.eliminarItem')
  eliminarItemCarrito(
    @Payload()
    payload: {
      clienteId: number;
      usuarioId: number;
      itemId: number;
    },
  ) {
    return this.handleNatsRequest(
      'inventario.carrito.eliminarItem',
      payload,
      () =>
        this.carritoService.eliminarItem(
          payload.clienteId,
          payload.usuarioId,
          payload.itemId,
        ),
    );
  }

  @MessagePattern('inventario.carrito.olvidar')
  olvidarCarrito(
    @Payload()
    payload: {
      clienteId: number;
      usuarioId: number;
    },
  ) {
    return this.handleNatsRequest('inventario.carrito.olvidar', payload, () =>
      this.carritoService.olvidarCarrito(payload.clienteId, payload.usuarioId),
    );
  }

  @MessagePattern('inventario.carrito.checkout')
  checkoutCarrito(
    @Payload()
    payload: {
      clienteId: number;
      usuarioId: number;
      dto: CheckoutCarritoDto;
    },
  ) {
    return this.handleNatsRequest('inventario.carrito.checkout', payload, () =>
      this.carritoService.checkout(
        payload.clienteId,
        payload.usuarioId,
        payload.dto,
      ),
    );
  }
}
