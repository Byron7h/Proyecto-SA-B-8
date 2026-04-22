import {
  Injectable,
  Inject,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ClientProxy } from '@nestjs/microservices';
import { Repository, In } from 'typeorm';
import { firstValueFrom } from 'rxjs';
import { Inventario } from '../domain/entitites/inventario.entity';
import { EstadoInventario } from '../domain/entitites/estadoInventario.entity';
import { TipoProducto } from '../domain/entitites/tipoProducto.entity';
import { LogsService } from './logs.service';
import { ResourceNotFoundException } from '../exceptions/resource-not-found.exception';
import { ValidationFailedException } from '../exceptions/validation-failed.exception';

@Injectable()
export class InventarioService {
  // Logger de negocio: operaciones exitosas (info). Errores se centralizan en el filtro global.
  private readonly logger = new Logger(InventarioService.name);

  constructor(
    @InjectRepository(Inventario)
    private readonly inventarioRepo: Repository<Inventario>,

    @InjectRepository(EstadoInventario)
    private readonly estadoRepo: Repository<EstadoInventario>,

    @InjectRepository(TipoProducto)
    private readonly tipoProductoRepo: Repository<TipoProducto>,

    private readonly logsService: LogsService,

    @Inject('NOTIFICATIONS_SERVICE')
    private readonly notificationsClient: ClientProxy,
  ) {}

  private normalizarTipoProducto(tipoProducto?: string): string {
    if (!tipoProducto) {
      return 'OTRO';
    }

    const normalizado = tipoProducto
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^A-Za-z0-9]+/g, '_')
      .toUpperCase();

    const aliasTipos: Record<string, string> = {
      TABLETAS: 'TABLETA',
      CAPSULAS: 'CAPSULA',
      CREMAS: 'CREMA',
      JARABES: 'JARABE',
      INYECTABLES: 'INYECTABLE',
      SOLUCIONES: 'SOLUCION',
      GELES: 'GEL',
      ANALGESICO: 'TABLETA',
      ANTIBIOTICO: 'CAPSULA',
      VITAMINA: 'TABLETA',
      DERMATOLOGICO: 'CREMA',
      HIGIENE: 'OTRO',
    };

    const tipoComun = aliasTipos[normalizado] ?? normalizado;

    return tipoComun || 'OTRO';
  }

  private async resolverTipoProducto(
    tipoProducto?: string,
  ): Promise<TipoProducto | null> {
    const codigo = this.normalizarTipoProducto(tipoProducto);

    let tipo = await this.tipoProductoRepo.findOne({
      where: { codigo, activo: true },
    });

    if (!tipo) {
      tipo = await this.tipoProductoRepo.findOne({
        where: { codigo: 'OTRO', activo: true },
      });
    }

    return tipo;
  }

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
      // 404 de dominio: el filtro global la traduce a warn y respuesta estandar.
      throw new ResourceNotFoundException(
        'EstadoInventario',
        'estado',
        'Disponible',
      );
    }

    const inventarioExistente = await this.inventarioRepo.findOne({
      where: { numero_lote: datosLote.numeroLote },
    });

    const tipoProducto = await this.resolverTipoProducto(
      datosLote.tipoProducto,
    );
    const tipoProductoNormalizado = tipoProducto?.codigo ?? 'OTRO';

    if (inventarioExistente) {
      inventarioExistente.cantidad += datosLote.cantidad;
      inventarioExistente.tipo_producto = tipoProductoNormalizado;
      inventarioExistente.tipo_producto_ref = tipoProducto;
      const actualizado = await this.inventarioRepo.save(inventarioExistente);

      await this.logsService.registrar({
        inventarioId: actualizado.id,
        accion: 'STOCK_ACTUALIZADO',
        estadoAnteriorId: estadoDisponible.id,
        estadoNuevoId: estadoDisponible.id,
        realizadoPor: datosLote.usuarioId,
        comentario: `Stock actualizado sumando ${datosLote.cantidad} unidades del lote ${datosLote.numeroLote}`,
      });

      this.logger.log({
        message: `Lote ${datosLote.numeroLote} actualizado sumando ${datosLote.cantidad} unidades`,
        service: 'ms-inventory',
        traceId: null,
      });

      return actualizado;
    }

    const nuevoInventario = this.inventarioRepo.create({
      nombre_producto: datosLote.nombreProducto,
      tipo_producto: tipoProductoNormalizado,
      cantidad: datosLote.cantidad,
      unidad: datosLote.unidad,
      numero_lote: datosLote.numeroLote,
      fecha_vencimiento: new Date(datosLote.fechaVencimiento),
      tipo_producto_ref: tipoProducto,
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

    this.logger.log({
      message: `Lote ${datosLote.numeroLote} trasladado a inventario`,
      service: 'ms-inventory',
      traceId: null,
    });

    return guardado;
  }

  // ═══════════════════════════════════════════════
  //  Stock por lote (estado "Disponible")
  // ═══════════════════════════════════════════════

  /**
   * Devuelve los lotes que aún NO han sido trasladados a inventario.
   * Son los que tienen estado "Disponible" (stock por lote).
   * Acepta parámetros opcionales de búsqueda: q (nombre o lote)
   */
  async obtenerLotes(filtros?: { q?: string }): Promise<Inventario[]> {
    const query = this.inventarioRepo.createQueryBuilder('inv')
      .leftJoinAndSelect('inv.estado', 'estado')
      .where('estado.estado = :estado', { estado: 'Disponible' });

    if (filtros?.q) {
      const searchTerm = `%${filtros.q.toLowerCase()}%`;
      query.andWhere(
        'LOWER(inv.nombre_producto) LIKE :search OR LOWER(inv.numero_lote) LIKE :search',
        { search: searchTerm },
      );
    }

    return query.orderBy('inv.fecha_ingreso', 'DESC').getMany();
  }

  /**
   * Traslada un lote de "Disponible" a "Inventariado".
   * Solo lotes con estado "Disponible" pueden ser trasladados.
   */
  async trasladarAInventario(
    id: number,
    precio_base: number,
    usuarioId: number,
  ): Promise<Inventario> {
    const lote = await this.inventarioRepo.findOne({
      where: { id },
      relations: ['estado'],
    });

    if (!lote) {
      throw new ResourceNotFoundException('Lote', 'id', id);
    }

    if (lote.estado?.estado !== 'Disponible') {
      // 400 de dominio: el filtro global la traduce a warn.
      throw new ValidationFailedException(
        `Solo se pueden trasladar lotes en estado "Disponible". Estado actual: "${lote.estado?.estado}"`,
      );
    }

    const estadoInventariado = await this.estadoRepo.findOne({
      where: { estado: 'Inventariado' },
    });

    if (!estadoInventariado) {
      throw new ResourceNotFoundException(
        'EstadoInventario',
        'estado',
        'Inventariado',
      );
    }

    const estadoAnteriorObj = lote.estado;
    lote.estado = estadoInventariado;
    lote.precio_base = precio_base;
    const actualizado = await this.inventarioRepo.save(lote);

    await this.logsService.registrar({
      inventarioId: lote.id,
      accion: 'LOTE_INVENTARIADO',
      estadoAnteriorId: estadoAnteriorObj.id,
      estadoNuevoId: estadoInventariado.id,
      realizadoPor: usuarioId,
      comentario: `Lote ${lote.numero_lote} trasladado a inventario con precio ${precio_base}`,
    });

    this.logger.log({
      message: `Lote ${lote.numero_lote} inventariado exitosamente`,
      service: 'ms-inventory',
      traceId: null,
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
      throw new ResourceNotFoundException('Inventario', 'id', inventarioId);
    }

    if (inventario.cantidad > 100) {
      throw new ValidationFailedException('El producto no tiene bajo stock');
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

    this.logger.log({
      message: `Notificacion de bajo stock enviada para inventario ${inventario.id}`,
      service: 'ms-inventory',
      traceId: null,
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
      throw new ResourceNotFoundException('Inventario', 'id', inventarioId);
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
      throw new ResourceNotFoundException('Inventario', 'id', inventarioId);
    }

    if (inventario.cantidad < cantidad) {
      throw new ValidationFailedException(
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

    const actualizado = await this.inventarioRepo.save(inventario);

    this.notificationsClient.emit('inventory.stock.updated', {
      inventarioId: actualizado.id,
      numeroLote: actualizado.numero_lote,
      cantidadActual: actualizado.cantidad,
      estado: actualizado.estado?.estado,
    });

    // Info de exito para trazabilidad funcional en Kibana.
    this.logger.log({
      message: `Stock descontado para inventario ${actualizado.id}. Cantidad actual: ${actualizado.cantidad}`,
      service: 'ms-inventory',
      traceId: null,
    });

    return actualizado;
  }
}
