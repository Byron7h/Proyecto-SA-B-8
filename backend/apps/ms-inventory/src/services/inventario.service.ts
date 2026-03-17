import {
  Injectable,
  Inject,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ClientProxy } from '@nestjs/microservices';
import { Repository, Not, In } from 'typeorm';
import { firstValueFrom } from 'rxjs';
import { Inventario } from '../domain/entitites/inventario.entity';
import { EstadoInventario } from '../domain/entitites/estadoInventario.entity';
import { LogsService } from './logs.service';

@Injectable()
export class InventarioService {
  constructor(
    @InjectRepository(Inventario)
    private readonly inventarioRepo: Repository<Inventario>,

    @InjectRepository(EstadoInventario)
    private readonly estadoRepo: Repository<EstadoInventario>,

    private readonly logsService: LogsService,

    @Inject('NOTIFICATIONS_SERVICE')
    private readonly notificationsClient: ClientProxy,
  ) {}

  // Recibe datos del lote liberado — conectará con ms-calidad (via NATS)
  // Crea el lote con estado "Disponible" (stock por lote, aún NO inventariado)
  async trasladar(datosLote: {
    nombreProducto: string;
    tipoProducto: string;
    cantidad: number;
    unidad: string;
    numeroLote: string;
    fechaVencimiento: string;
    usuarioId: number;
  }): Promise<Inventario> {
    const estadoDisponible = await this.estadoRepo.findOne({
      where: { estado: 'Disponible' },
    });

    if (!estadoDisponible) {
      throw new NotFoundException('Estado Disponible no encontrado');
    }

    const inventarioExistente = await this.inventarioRepo.findOne({
      where: { numero_lote: datosLote.numeroLote },
    });

    if (inventarioExistente) {
      inventarioExistente.cantidad += datosLote.cantidad;
      const actualizado = await this.inventarioRepo.save(inventarioExistente);

      await this.logsService.registrar({
        inventarioId: actualizado.id,
        accion: 'STOCK_ACTUALIZADO',
        estadoAnteriorId: estadoDisponible.id,
        estadoNuevoId: estadoDisponible.id,
        realizadoPor: datosLote.usuarioId,
        comentario: `Stock actualizado sumando ${datosLote.cantidad} unidades del lote ${datosLote.numeroLote}`,
      });

      return actualizado;
    }

    const nuevoInventario = this.inventarioRepo.create({
      nombre_producto: datosLote.nombreProducto,
      tipo_producto: datosLote.tipoProducto,
      cantidad: datosLote.cantidad,
      unidad: datosLote.unidad,
      numero_lote: datosLote.numeroLote,
      fecha_vencimiento: new Date(datosLote.fechaVencimiento),
      estado: estadoDisponible,
      creado_por: datosLote.usuarioId,
    });

    const guardado = await this.inventarioRepo.save(nuevoInventario);

    await this.logsService.registrar({
      inventarioId: guardado.id,
      accion: 'LOTE_TRASLADADO',
      estadoNuevoId: estadoDisponible.id,
      realizadoPor: datosLote.usuarioId,
      comentario: `Lote ${datosLote.numeroLote} trasladado a inventario`,
    });

    return guardado;
  }

  // ═══════════════════════════════════════════════
  //  Stock por lote (estado "Disponible")
  // ═══════════════════════════════════════════════

  /**
   * Devuelve los lotes que aún NO han sido trasladados a inventario.
   * Son los que tienen estado "Disponible" (stock por lote).
   */
  async obtenerLotes(): Promise<Inventario[]> {
    return this.inventarioRepo.find({
      relations: ['estado'],
      where: {
        estado: { estado: 'Disponible' },
      },
      order: { fecha_ingreso: 'DESC' },
    });
  }

  /**
   * Traslada un lote de "Disponible" a "Inventariado".
   * Solo lotes con estado "Disponible" pueden ser trasladados.
   */
  async trasladarAInventario(
    id: number,
    usuarioId: number,
  ): Promise<Inventario> {
    const lote = await this.inventarioRepo.findOne({
      where: { id },
      relations: ['estado'],
    });

    if (!lote) {
      throw new NotFoundException(`Lote con id ${id} no encontrado`);
    }

    if (lote.estado?.estado !== 'Disponible') {
      throw new BadRequestException(
        `Solo se pueden trasladar lotes en estado "Disponible". Estado actual: "${lote.estado?.estado}"`,
      );
    }

    const estadoInventariado = await this.estadoRepo.findOne({
      where: { estado: 'Inventariado' },
    });

    if (!estadoInventariado) {
      throw new NotFoundException(
        'Estado "Inventariado" no encontrado en la BD',
      );
    }

    const estadoAnteriorObj = lote.estado;
    lote.estado = estadoInventariado;
    const actualizado = await this.inventarioRepo.save(lote);

    await this.logsService.registrar({
      inventarioId: lote.id,
      accion: 'LOTE_INVENTARIADO',
      estadoAnteriorId: estadoAnteriorObj.id,
      estadoNuevoId: estadoInventariado.id,
      realizadoPor: usuarioId,
      comentario: `Lote ${lote.numero_lote} trasladado a inventario`,
    });

    return actualizado;
  }

  // ═══════════════════════════════════════════════
  //  Inventario general (estado "Inventariado")
  // ═══════════════════════════════════════════════

  async obtenerStock(): Promise<Inventario[]> {
    return this.inventarioRepo.find({
      relations: ['estado'],
      where: {
        estado: { estado: In(['Inventariado', 'Agotado']) },
      },
      order: { cantidad: 'ASC' },
    });
  }

  async obtenerBajoStock(): Promise<Inventario[]> {
    return this.inventarioRepo
      .createQueryBuilder('inv')
      .leftJoinAndSelect('inv.estado', 'estado')
      .where('inv.cantidad <= :limite', { limite: 100 })
      .andWhere('estado.estado = :estado', { estado: 'Inventariado' })
      .orderBy('inv.cantidad', 'ASC')
      .getMany();
  }

  // Envia correo al jefe de planificacion via ms-notifications (NATS)
  async notificarStock(
    inventarioId: number,
    usuarioId: number,
    emailDestino?: string,
  ): Promise<{ mensaje: string }> {
    const inventario = await this.inventarioRepo.findOne({
      where: { id: inventarioId },
    });

    if (!inventario) {
      throw new NotFoundException(
        `Inventario con id ${inventarioId} no encontrado`,
      );
    }

    if (inventario.cantidad > 100) {
      throw new BadRequestException('El producto no tiene bajo stock');
    }

    // Enviar correo via ms-notifications
    const to = emailDestino ?? process.env.NOTIFY_LOW_STOCK_EMAIL;
    if (to) {
      const fechaVenc = inventario.fecha_vencimiento
        ? new Date(inventario.fecha_vencimiento).toLocaleDateString('es-GT', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
          })
        : 'N/A';

      await firstValueFrom(
        this.notificationsClient.send('notifications.email.send', {
          to,
          templateKey: 'inventory.low-stock',
          variables: {
            nombreProducto: inventario.nombre_producto,
            tipoProducto: inventario.tipo_producto ?? '',
            numeroLote: inventario.numero_lote ?? '',
            cantidadActual: String(inventario.cantidad),
            unidad: inventario.unidad ?? 'unidades',
            fechaVencimiento: fechaVenc,
          },
        }),
      );
    }

    // Marcar como notificado para que el botón se desactive en el frontend
    inventario.notificado = true;
    await this.inventarioRepo.save(inventario);

    await this.logsService.registrar({
      inventarioId: inventario.id,
      accion: 'NOTIFICACION_BAJO_STOCK',
      realizadoPor: usuarioId,
      comentario: `Notificación de bajo stock enviada${to ? ` a ${to}` : ''}. Stock actual: ${inventario.cantidad}`,
    });

    return {
      mensaje: `Notificación enviada para producto ${inventario.nombre_producto}`,
    };
  }

  async verificarStock(
    inventarioId: number,
    cantidadRequerida: number,
  ): Promise<boolean> {
    const inventario = await this.inventarioRepo.findOne({
      where: { id: inventarioId },
    });

    if (!inventario) {
      throw new NotFoundException(
        `Inventario con id ${inventarioId} no encontrado`,
      );
    }

    return inventario.cantidad >= cantidadRequerida;
  }

  async descontarStock(
    inventarioId: number,
    cantidad: number,
  ): Promise<Inventario> {
    const inventario = await this.inventarioRepo.findOne({
      where: { id: inventarioId },
      relations: ['estado'],
    });

    if (!inventario) {
      throw new NotFoundException(
        `Inventario con id ${inventarioId} no encontrado`,
      );
    }

    if (inventario.cantidad < cantidad) {
      throw new BadRequestException(
        'Stock insuficiente para realizar el pedido',
      );
    }

    inventario.cantidad -= cantidad;

    if (inventario.cantidad === 0) {
      const estadoAgotado = await this.estadoRepo.findOne({
        where: { estado: 'Agotado' },
      });
      if (estadoAgotado) {
        inventario.estado = estadoAgotado;
      }
    }

    return this.inventarioRepo.save(inventario);
  }
}
