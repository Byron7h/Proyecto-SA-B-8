import {
  Injectable,
  Logger,
  Inject,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ClientProxy } from '@nestjs/microservices';
import { Repository } from 'typeorm';
import { firstValueFrom } from 'rxjs';
import { PedidoDistribucion } from '../domain/entitites/pedidoDistribucion.entity';
import { DetallePedido } from '../domain/entitites/detallePedido.entity';
import { EstadoPedido } from '../domain/entitites/estadoPedido.entity';
import { CreatePedidoDto } from '../domain/dto/crearPedido.dto';
import { InventarioService } from './inventario.service';
import { LogsService } from './logs.service';
import { ResourceNotFoundException } from '../exceptions/resource-not-found.exception';
import { ValidationFailedException } from '../exceptions/validation-failed.exception';

@Injectable()
export class PedidosService {
  // Logs info de hitos del flujo de pedidos; errores se tipifican con excepciones custom.
  private readonly logger = new Logger(PedidosService.name);

  constructor(
    @InjectRepository(PedidoDistribucion)
    private readonly pedidoRepo: Repository<PedidoDistribucion>,

    @InjectRepository(DetallePedido)
    private readonly detalleRepo: Repository<DetallePedido>,

    @InjectRepository(EstadoPedido)
    private readonly estadoRepo: Repository<EstadoPedido>,

    private readonly inventarioService: InventarioService,
    private readonly logsService: LogsService,

    @Inject('NOTIFICATIONS_SERVICE')
    private readonly notificationsClient: ClientProxy,
  ) {}

  private async generarNumeroPedido(): Promise<string> {
    const anio = new Date().getFullYear();
    const ultimo = await this.pedidoRepo.find({
      order: { id: 'DESC' },
      take: 1,
    });
    const siguienteId = ultimo.length > 0 ? ultimo[0].id + 1 : 1;
    return `VTN-${siguienteId}-${anio}`;
  }

  private async obtenerEstado(nombreEstado: string): Promise<EstadoPedido> {
    const estado = await this.estadoRepo.findOne({
      where: { estado: nombreEstado },
    });
    if (!estado) {
      // 404 de catalogo: se maneja en el filtro global con nivel warn.
      throw new ResourceNotFoundException('EstadoPedido', 'estado', nombreEstado);
    }
    return estado;
  }

  async crear(
    dto: CreatePedidoDto,
    usuarioId: number,
  ): Promise<PedidoDistribucion> {
    for (const detalle of dto.detalles) {
      const hayStock = await this.inventarioService.verificarStock(
        detalle.inventario_id,
        detalle.cantidad,
      );
      if (!hayStock) {
        throw new ValidationFailedException(
          `Stock insuficiente para el inventario id ${detalle.inventario_id}`,
        );
      }
    }

    const estadoPendiente = await this.obtenerEstado('Pendiente');
    const numeroPedido = await this.generarNumeroPedido();

    const pedido = this.pedidoRepo.create({
      numero_pedido: numeroPedido,
      cliente_id: dto.cliente_id,
      nombre_cliente: dto.nombre_cliente,
      nit_cliente: dto.nit_cliente,
      direccion_entrega: dto.direccion_entrega,
      origen: dto.origen ?? 'INTERNO',
      carrito_id: dto.carrito_id ?? null,
      estado: estadoPendiente,
      creado_por: usuarioId,
    });

    const pedidoGuardado = await this.pedidoRepo.save(pedido);

    for (const detalleDto of dto.detalles) {
      await this.inventarioService.descontarStock(
        detalleDto.inventario_id,
        detalleDto.cantidad,
      );

      const detalle = this.detalleRepo.create({
        pedido: pedidoGuardado,
        inventario: { id: detalleDto.inventario_id },
        cantidad: detalleDto.cantidad,
        precio_unitario: detalleDto.precio_unitario,
      });
      await this.detalleRepo.save(detalle);
    }

    await this.logsService.registrar({
      pedidoId: pedidoGuardado.id,
      accion: 'PEDIDO_CREADO',
      realizadoPor: usuarioId,
      comentario: `Pedido ${numeroPedido} creado`,
    });

    this.notificationsClient.emit('inventory.order.created', {
      pedidoId: pedidoGuardado.id,
      numeroPedido: numeroPedido,
      clienteId: dto.cliente_id,
      estado: 'Pendiente',
      origen: dto.origen ?? 'INTERNO',
      totalDetalles: dto.detalles.length,
    });

    const correoNotificacion = process.env.NOTIFY_ORDERS_EMAIL;
    if (correoNotificacion) {
      await firstValueFrom(
        this.notificationsClient.send('notifications.email.send', {
          to: correoNotificacion,
          templateKey: 'inventory.order-created',
          variables: {
            numeroPedido,
            nombreCliente: dto.nombre_cliente,
            nitCliente: dto.nit_cliente,
            direccionEntrega: dto.direccion_entrega,
            origen: dto.origen ?? 'INTERNO',
          },
        }),
      );
    }

    this.logger.log({
      message: `Pedido ${numeroPedido} creado exitosamente`,
      service: 'ms-inventory',
      traceId: null,
    });

    return this.obtenerPorId(pedidoGuardado.id);
  }

  async obtenerTodos(): Promise<PedidoDistribucion[]> {
    return this.pedidoRepo.find({
      relations: ['estado', 'detalles', 'detalles.inventario'],
      order: { fecha_creacion: 'DESC' },
    });
  }

  async obtenerPorId(id: number): Promise<PedidoDistribucion> {
    const pedido = await this.pedidoRepo.findOne({
      where: { id },
      relations: ['estado', 'detalles', 'detalles.inventario'],
    });
    if (!pedido) {
      throw new ResourceNotFoundException('Pedido', 'id', id);
    }
    return pedido;
  }

  async enviar(id: number, usuarioId: number): Promise<PedidoDistribucion> {
    const pedido = await this.obtenerPorId(id);
    const estadoActual = pedido.estado.estado;

    if (estadoActual !== 'Pendiente') {
      throw new ValidationFailedException(
        'Solo se pueden enviar pedidos en estado Pendiente',
      );
    }

    const estadoTransito = await this.obtenerEstado('En Tránsito');
    pedido.estado = estadoTransito;
    pedido.fecha_envio = new Date();

    const actualizado = await this.pedidoRepo.save(pedido);

    await this.logsService.registrar({
      pedidoId: id,
      accion: 'PEDIDO_ENVIADO',
      realizadoPor: usuarioId,
      comentario: `Pedido ${pedido.numero_pedido} enviado`,
    });

    this.notificationsClient.emit('inventory.order.status.changed', {
      pedidoId: id,
      numeroPedido: pedido.numero_pedido,
      estadoAnterior: estadoActual,
      estadoNuevo: 'En Tránsito',
    });

    this.logger.log({
      message: `Pedido ${pedido.numero_pedido} enviado exitosamente`,
      service: 'ms-inventory',
      traceId: null,
    });

    return actualizado;
  }

  async finalizar(id: number, usuarioId: number): Promise<PedidoDistribucion> {
    const pedido = await this.obtenerPorId(id);
    const estadoActual = pedido.estado.estado;

    if (estadoActual !== 'En Tránsito') {
      throw new ValidationFailedException(
        'Solo se pueden finalizar pedidos en estado En Tránsito',
      );
    }

    const estadoFinalizado = await this.obtenerEstado('Finalizado');
    pedido.estado = estadoFinalizado;
    pedido.fecha_entrega = new Date();

    const actualizado = await this.pedidoRepo.save(pedido);

    await this.logsService.registrar({
      pedidoId: id,
      accion: 'PEDIDO_FINALIZADO',
      realizadoPor: usuarioId,
      comentario: `Pedido ${pedido.numero_pedido} finalizado`,
    });

    this.notificationsClient.emit('inventory.order.status.changed', {
      pedidoId: id,
      numeroPedido: pedido.numero_pedido,
      estadoAnterior: estadoActual,
      estadoNuevo: 'Finalizado',
    });

    this.logger.log({
      message: `Pedido ${pedido.numero_pedido} finalizado exitosamente`,
      service: 'ms-inventory',
      traceId: null,
    });

    return actualizado;
  }
}
