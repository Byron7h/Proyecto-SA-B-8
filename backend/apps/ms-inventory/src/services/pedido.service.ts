import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PedidoDistribucion } from '../domain/entitites/pedidoDistribucion.entity';
import { DetallePedido } from '../domain/entitites/detallePedido.entity';
import { EstadoPedido } from '../domain/entitites/estadoPedido.entity';
import { CreatePedidoDto } from '../domain/dto/crearPedido.dto';
import { InventarioService } from './inventario.service';
import { LogsService } from './logs.service';

@Injectable()
export class PedidosService {
  constructor(
    @InjectRepository(PedidoDistribucion)
    private readonly pedidoRepo: Repository<PedidoDistribucion>,

    @InjectRepository(DetallePedido)
    private readonly detalleRepo: Repository<DetallePedido>,

    @InjectRepository(EstadoPedido)
    private readonly estadoRepo: Repository<EstadoPedido>,

    private readonly inventarioService: InventarioService,
    private readonly logsService: LogsService,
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
      throw new NotFoundException(`Estado ${nombreEstado} no encontrado`);
    }
    return estado;
  }

  async crear(dto: CreatePedidoDto, usuarioId: number): Promise<PedidoDistribucion> {
    for (const detalle of dto.detalles) {
      const hayStock = await this.inventarioService.verificarStock(
        detalle.inventario_id,
        detalle.cantidad,
      );
      if (!hayStock) {
        throw new BadRequestException(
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
      entidad: 'PEDIDO',
      entidadId: pedidoGuardado.id,
      accion: 'PEDIDO_CREADO',
      estadoNuevo: 'Pendiente',
      realizadoPor: usuarioId,
      comentario: `Pedido ${numeroPedido} creado`,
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
      throw new NotFoundException(`Pedido con id ${id} no encontrado`);
    }
    return pedido;
  }

  async enviar(id: number, usuarioId: number): Promise<PedidoDistribucion> {
    const pedido = await this.obtenerPorId(id);
    const estadoActual = pedido.estado.estado;

    if (estadoActual !== 'Pendiente') {
      throw new BadRequestException('Solo se pueden enviar pedidos en estado Pendiente');
    }

    const estadoTransito = await this.obtenerEstado('En Tránsito');
    pedido.estado = estadoTransito;
    pedido.fecha_envio = new Date();

    const actualizado = await this.pedidoRepo.save(pedido);

    await this.logsService.registrar({
      entidad: 'PEDIDO',
      entidadId: id,
      accion: 'PEDIDO_ENVIADO',
      estadoAnterior: estadoActual,
      estadoNuevo: 'En Tránsito',
      realizadoPor: usuarioId,
      comentario: `Pedido ${pedido.numero_pedido} enviado`,
    });

    return actualizado;
  }

  async finalizar(id: number, usuarioId: number): Promise<PedidoDistribucion> {
    const pedido = await this.obtenerPorId(id);
    const estadoActual = pedido.estado.estado;

    if (estadoActual !== 'En Tránsito') {
      throw new BadRequestException('Solo se pueden finalizar pedidos en estado En Tránsito');
    }

    const estadoFinalizado = await this.obtenerEstado('Finalizado');
    pedido.estado = estadoFinalizado;
    pedido.fecha_entrega = new Date();

    const actualizado = await this.pedidoRepo.save(pedido);

    await this.logsService.registrar({
      entidad: 'PEDIDO',
      entidadId: id,
      accion: 'PEDIDO_FINALIZADO',
      estadoAnterior: estadoActual,
      estadoNuevo: 'Finalizado',
      realizadoPor: usuarioId,
      comentario: `Pedido ${pedido.numero_pedido} finalizado`,
    });

    return actualizado;
  }
}