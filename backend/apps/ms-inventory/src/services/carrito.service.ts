import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CarritoEcommerce } from '../domain/entitites/carritoEcommerce.entity';
import { CarritoItem } from '../domain/entitites/carritoItem.entity';
import { Inventario } from '../domain/entitites/inventario.entity';
import { DescuentoVolumen } from '../domain/entitites/descuentoVolumen.entity';
import {
  AddCarritoItemDto,
  CheckoutCarritoDto,
  UpdateCarritoItemDto,
} from '../domain/dto/ecommerce.dto';
import { PedidosService } from './pedido.service';
import { LogsService } from './logs.service';
import { ResourceNotFoundException } from '../exceptions/resource-not-found.exception';
import { ValidationFailedException } from '../exceptions/validation-failed.exception';
import { EcommerceMetricsService } from '../observability/ecommerce-metrics.service';

@Injectable()
export class CarritoService {
  // Logs info para operaciones exitosas del carrito y debug para diagnostico local.
  private readonly logger = new Logger(CarritoService.name);

  constructor(
    @InjectRepository(CarritoEcommerce)
    private readonly carritoRepo: Repository<CarritoEcommerce>,

    @InjectRepository(CarritoItem)
    private readonly carritoItemRepo: Repository<CarritoItem>,

    @InjectRepository(Inventario)
    private readonly inventarioRepo: Repository<Inventario>,

    @InjectRepository(DescuentoVolumen)
    private readonly descuentoRepo: Repository<DescuentoVolumen>,

    private readonly pedidosService: PedidosService,
    private readonly logsService: LogsService,
    private readonly ecommerceMetricsService: EcommerceMetricsService,
  ) {}

  private async registrarLogSeguro(params: {
    accion: string;
    realizadoPor: number;
    comentario?: string;
    inventarioId?: number;
    pedidoId?: number;
    estadoAnteriorId?: number;
    estadoNuevoId?: number;
  }): Promise<void> {
    // Evita que una falla de auditoria rompa la operacion principal de negocio.
    try {
      await this.logsService.registrar(params);
    } catch (error) {
      this.logger.warn(
        `No se pudo registrar log '${params.accion}' para usuario ${params.realizadoPor}`,
      );
      this.logger.debug(error instanceof Error ? error.stack : String(error));
    }
  }

  private async respuestaCarritoSegura(clienteId: number) {
    try {
      return await this.obtenerCarrito(clienteId);
    } catch (error) {
      this.logger.error(
        `No se pudo construir la respuesta completa del carrito para cliente ${clienteId}`,
      );
      this.logger.debug(error instanceof Error ? error.stack : String(error));
      return {
        mensaje: 'Producto agregado al carrito',
        cliente_id: clienteId,
      };
    }
  }

  private esErrorDuplicadoCarritoItem(error: unknown): boolean {
    const pgError = error as {
      code?: string;
      constraint?: string;
      driverError?: { code?: string; constraint?: string };
    };
    const code = pgError?.code ?? pgError?.driverError?.code;
    const constraint = pgError?.constraint ?? pgError?.driverError?.constraint;
    return code === '23505' && constraint === 'idx_carrito_item_unique';
  }

  private async obtenerCarritoAbierto(
    clienteId: number,
    crearSiNoExiste = true,
  ): Promise<CarritoEcommerce | null> {
    let carrito = await this.carritoRepo.findOne({
      where: { cliente_id: clienteId, estado: 'ABIERTO' },
      relations: [
        'items',
        'items.inventario',
        'items.inventario.estado',
        'items.inventario.tipo_producto_ref',
      ],
    });

    if (!carrito && crearSiNoExiste) {
      carrito = this.carritoRepo.create({
        cliente_id: clienteId,
        estado: 'ABIERTO',
      });
      carrito = await this.carritoRepo.save(carrito);
      carrito.items = [];
    }

    return carrito;
  }

  private construirCarritoVacio(clienteId: number) {
    return {
      id: null,
      cliente_id: clienteId,
      estado: 'ABIERTO',
      items: [],
      resumen: {
        total_items: 0,
        subtotal: 0,
        descuento_total: 0,
        total: 0,
      },
    };
  }

  private async eliminarCarritoSiVacio(carritoId: number): Promise<boolean> {
    const totalItems = await this.carritoItemRepo.count({
      where: { carrito: { id: carritoId } },
    });

    if (totalItems > 0) {
      return false;
    }

    await this.carritoRepo.delete(carritoId);
    return true;
  }

  private async obtenerDescuento(
    tipoProductoId: number | null,
    cantidad: number,
  ): Promise<number> {
    const descuento = await this.descuentoRepo
      .createQueryBuilder('d')
      .leftJoinAndSelect('d.tipo_producto', 'tipo')
      .where('d.activo = true')
      .andWhere('d.cantidad_minima <= :cantidad', { cantidad })
      .andWhere(
        '(d.cantidad_maxima IS NULL OR d.cantidad_maxima >= :cantidad)',
        { cantidad },
      )
      .andWhere('(tipo.id = :tipoProductoId OR tipo.id IS NULL)', {
        tipoProductoId: tipoProductoId ?? -1,
      })
      .orderBy('CASE WHEN tipo.id IS NULL THEN 0 ELSE 1 END', 'DESC')
      .addOrderBy('d.porcentaje_descuento', 'DESC')
      .getOne();

    return descuento ? Number(descuento.porcentaje_descuento) : 0;
  }

  private formatearCarrito(carrito: CarritoEcommerce) {
    const items = (carrito.items ?? [])
      .filter(
        (item) => item.inventario !== null && item.inventario !== undefined,
      )
      .map((item) => {
        const precioUnitario = Number(item.precio_unitario);
        const descuentoPorcentaje = Number(item.descuento_porcentaje ?? 0);
        const subtotalSinDescuento = precioUnitario * item.cantidad;
        const subtotal = subtotalSinDescuento * (1 - descuentoPorcentaje / 100);

        return {
          id: item.id,
          cantidad: item.cantidad,
          precio_unitario: precioUnitario,
          descuento_porcentaje: descuentoPorcentaje,
          subtotal_sin_descuento: Number(subtotalSinDescuento.toFixed(2)),
          subtotal: Number(subtotal.toFixed(2)),
          inventario: {
            id: item.inventario?.id,
            nombre_producto:
              item.inventario?.nombre_producto ?? 'Producto no disponible',
            tipo_producto: item.inventario?.tipo_producto,
            icono: item.inventario?.tipo_producto_ref?.icono ?? 'box',
            numero_lote: item.inventario?.numero_lote,
            unidad: item.inventario?.unidad,
            stock_actual: item.inventario?.cantidad,
            estado: item.inventario?.estado?.estado,
          },
        };
      });

    const subtotal = items.reduce(
      (acc, item) => acc + item.subtotal_sin_descuento,
      0,
    );
    const total = items.reduce((acc, item) => acc + item.subtotal, 0);

    return {
      id: carrito.id,
      cliente_id: carrito.cliente_id,
      estado: carrito.estado,
      items,
      resumen: {
        total_items: items.length,
        subtotal: Number(subtotal.toFixed(2)),
        descuento_total: Number((subtotal - total).toFixed(2)),
        total: Number(total.toFixed(2)),
      },
    };
  }

  private async validarInventarioParaCarrito(
    inventarioId: number,
    cantidad: number,
  ): Promise<Inventario> {
    // Reglas de negocio que se traducen a 404/400 mediante excepciones tipadas.
    const inventario = await this.inventarioRepo.findOne({
      where: { id: inventarioId },
      relations: ['estado', 'tipo_producto_ref'],
    });

    if (!inventario) {
      throw new ResourceNotFoundException('Inventario', 'id', inventarioId);
    }

    if (inventario.estado?.estado !== 'Inventariado') {
      throw new ValidationFailedException(
        'Solo se pueden comprar productos inventariados',
      );
    }

    if (inventario.cantidad < cantidad) {
      throw new ValidationFailedException(
        `Stock insuficiente para ${inventario.nombre_producto}. Disponible: ${inventario.cantidad}`,
      );
    }

    return inventario;
  }

  async obtenerCarrito(clienteId: number) {
    let carrito = await this.obtenerCarritoAbierto(clienteId, false);
    if (!carrito) {
      this.logger.log({
        message: `Carrito consultado sin resultados para cliente ${clienteId}`,
        service: 'ms-inventory',
        traceId: null,
      });
      return this.construirCarritoVacio(clienteId);
    }

    // Recargar con todas las relaciones para asegurar completitud
    carrito = await this.carritoRepo.findOne({
      where: { id: carrito.id },
      relations: [
        'items',
        'items.inventario',
        'items.inventario.estado',
        'items.inventario.tipo_producto_ref',
      ],
    });

    if (!carrito || !carrito.items) {
      return this.construirCarritoVacio(clienteId);
    }

    this.logger.log({
      message: `Carrito consultado para cliente ${clienteId}`,
      service: 'ms-inventory',
      traceId: null,
    });

    return this.formatearCarrito(carrito);
  }

  async agregarItem(
    clienteId: number,
    usuarioId: number,
    dto: AddCarritoItemDto,
  ) {
    const startedAt = process.hrtime.bigint();

    const carrito = await this.obtenerCarritoAbierto(clienteId, true);
    if (!carrito) {
      throw new InternalServerErrorException(
        'No se pudo crear o recuperar el carrito de compras',
      );
    }

    const inventario = await this.validarInventarioParaCarrito(
      dto.inventarioId,
      dto.cantidad,
    );

    // Registra latencia de consulta de disponibilidad
    const elapsedNanoseconds = process.hrtime.bigint() - startedAt;
    const durationSeconds = Number(elapsedNanoseconds) / 1_000_000_000;
    const productType = inventario.tipo_producto_ref?.nombre ?? 'unknown';
    this.ecommerceMetricsService.recordAvailabilityCheckDuration(
      durationSeconds,
      productType,
    );

    const itemExistente = await this.carritoItemRepo.findOne({
      where: {
        carrito: { id: carrito.id },
        inventario: { id: inventario.id },
      },
      relations: [
        'inventario',
        'inventario.estado',
        'inventario.tipo_producto_ref',
      ],
    });

    const cantidadFinal = (itemExistente?.cantidad ?? 0) + dto.cantidad;
    if (cantidadFinal > inventario.cantidad) {
      this.ecommerceMetricsService.recordStockUpdate(
        inventario.nombre_producto,
        'carrito_add',
        'out_of_stock',
        dto.cantidad,
      );
      throw new ValidationFailedException(
        `No hay suficiente stock para agregar ${dto.cantidad}. Disponible: ${inventario.cantidad}`,
      );
    }

    const descuento = await this.obtenerDescuento(
      inventario.tipo_producto_ref?.id ?? null,
      cantidadFinal,
    );

    if (itemExistente) {
      itemExistente.cantidad = cantidadFinal;
      itemExistente.precio_unitario = Number(inventario.precio_base ?? 0);
      itemExistente.descuento_porcentaje = descuento;
      itemExistente.actualizado_en = new Date();
      await this.carritoItemRepo.save(itemExistente);
    } else {
      const item = this.carritoItemRepo.create({
        carrito,
        inventario,
        cantidad: cantidadFinal,
        precio_unitario: Number(inventario.precio_base ?? 0),
        descuento_porcentaje: descuento,
      });
      try {
        await this.carritoItemRepo.save(item);
      } catch (error) {
        // Si hubo inserciones concurrentes del mismo producto, recuperamos y actualizamos.
        if (!this.esErrorDuplicadoCarritoItem(error)) {
          throw error;
        }

        const itemConcurrente = await this.carritoItemRepo.findOne({
          where: {
            carrito: { id: carrito.id },
            inventario: { id: inventario.id },
          },
          relations: [
            'inventario',
            'inventario.estado',
            'inventario.tipo_producto_ref',
          ],
        });

        if (!itemConcurrente) {
          throw error;
        }

        const nuevaCantidad = itemConcurrente.cantidad + dto.cantidad;
        if (nuevaCantidad > inventario.cantidad) {
          throw new ValidationFailedException(
            `No hay suficiente stock para agregar ${dto.cantidad}. Disponible: ${inventario.cantidad}`,
          );
        }

        const descuentoConcurrente = await this.obtenerDescuento(
          inventario.tipo_producto_ref?.id ?? null,
          nuevaCantidad,
        );

        itemConcurrente.cantidad = nuevaCantidad;
        itemConcurrente.precio_unitario = Number(inventario.precio_base ?? 0);
        itemConcurrente.descuento_porcentaje = descuentoConcurrente;
        itemConcurrente.actualizado_en = new Date();
        await this.carritoItemRepo.save(itemConcurrente);
      }
    }

    carrito.actualizado_en = new Date();
    await this.carritoRepo.save(carrito);

    await this.registrarLogSeguro({
      accion: 'CARRITO_ITEM_AGREGADO',
      realizadoPor: usuarioId,
      comentario: `Cliente ${clienteId} agregó inventario ${dto.inventarioId} (cantidad total ${cantidadFinal})`,
    });

    // Registra métrica de actualización de stock exitosa
    this.ecommerceMetricsService.recordStockUpdate(
      inventario.nombre_producto,
      'carrito_add',
      'success',
      dto.cantidad,
    );

    this.logger.log({
      message: `Item agregado al carrito del cliente ${clienteId}`,
      service: 'ms-inventory',
      traceId: null,
    });

    return this.respuestaCarritoSegura(clienteId);
  }

  async actualizarItem(
    clienteId: number,
    usuarioId: number,
    itemId: number,
    dto: UpdateCarritoItemDto,
  ) {
    const carrito = await this.obtenerCarritoAbierto(clienteId, false);
    if (!carrito) {
      throw new ResourceNotFoundException('Carrito', 'clienteId', clienteId);
    }

    const item = await this.carritoItemRepo.findOne({
      where: { id: itemId, carrito: { id: carrito.id } },
      relations: [
        'inventario',
        'inventario.estado',
        'inventario.tipo_producto_ref',
      ],
    });

    if (!item) {
      throw new ResourceNotFoundException('CarritoItem', 'id', itemId);
    }

    await this.validarInventarioParaCarrito(item.inventario.id, dto.cantidad);

    const descuento = await this.obtenerDescuento(
      item.inventario.tipo_producto_ref?.id ?? null,
      dto.cantidad,
    );
    item.cantidad = dto.cantidad;
    item.precio_unitario = Number(item.inventario.precio_base ?? 0);
    item.descuento_porcentaje = descuento;
    item.actualizado_en = new Date();
    await this.carritoItemRepo.save(item);

    carrito.actualizado_en = new Date();
    await this.carritoRepo.save(carrito);

    await this.registrarLogSeguro({
      accion: 'CARRITO_ITEM_ACTUALIZADO',
      realizadoPor: usuarioId,
      comentario: `Cliente ${clienteId} actualizó ítem ${itemId} a cantidad ${dto.cantidad}`,
    });

    this.logger.log({
      message: `Item ${itemId} actualizado en carrito de cliente ${clienteId}`,
      service: 'ms-inventory',
      traceId: null,
    });

    return this.obtenerCarrito(clienteId);
  }

  async eliminarItem(clienteId: number, usuarioId: number, itemId: number) {
    const carrito = await this.obtenerCarritoAbierto(clienteId, false);
    if (!carrito) {
      throw new ResourceNotFoundException('Carrito', 'clienteId', clienteId);
    }

    const item = await this.carritoItemRepo.findOne({
      where: { id: itemId, carrito: { id: carrito.id } },
      relations: ['inventario'],
    });

    if (!item) {
      throw new ResourceNotFoundException('CarritoItem', 'id', itemId);
    }

    await this.carritoItemRepo.delete(item.id);

    const eliminado = await this.eliminarCarritoSiVacio(carrito.id);
    if (!eliminado) {
      carrito.actualizado_en = new Date();
      await this.carritoRepo.save(carrito);
    }

    await this.registrarLogSeguro({
      accion: 'CARRITO_ITEM_ELIMINADO',
      realizadoPor: usuarioId,
      comentario: `Cliente ${clienteId} eliminó ítem ${itemId} del carrito`,
    });

    this.logger.log({
      message: `Item ${itemId} eliminado de carrito de cliente ${clienteId}`,
      service: 'ms-inventory',
      traceId: null,
    });

    if (eliminado) {
      return this.construirCarritoVacio(clienteId);
    }

    return this.obtenerCarrito(clienteId);
  }

  async olvidarCarrito(clienteId: number, usuarioId: number) {
    const carrito = await this.obtenerCarritoAbierto(clienteId, false);

    if (!carrito) {
      return {
        mensaje: 'No hay carrito activo para olvidar',
        carrito: this.construirCarritoVacio(clienteId),
      };
    }

    await this.carritoRepo.delete(carrito.id);

    await this.registrarLogSeguro({
      accion: 'CARRITO_OLVIDADO',
      realizadoPor: usuarioId,
      comentario: `Cliente ${clienteId} olvidó el carrito ${carrito.id}`,
    });

    this.logger.log({
      message: `Carrito ${carrito.id} olvidado por cliente ${clienteId}`,
      service: 'ms-inventory',
      traceId: null,
    });

    return {
      mensaje: 'Carrito eliminado correctamente',
      carrito: this.construirCarritoVacio(clienteId),
    };
  }

  async checkout(
    clienteId: number,
    usuarioId: number,
    dto: CheckoutCarritoDto,
  ) {
    const carrito = await this.obtenerCarritoAbierto(clienteId, false);

    if (!carrito) {
      throw new ValidationFailedException(
        'No hay carrito activo para checkout',
      );
    }

    if (!carrito.items?.length) {
      throw new ValidationFailedException('El carrito está vacio');
    }

    for (const item of carrito.items) {
      await this.validarInventarioParaCarrito(
        item.inventario.id,
        item.cantidad,
      );
    }

    const detalles = carrito.items.map((item) => {
      const precio = Number(item.precio_unitario);
      const descuento = Number(item.descuento_porcentaje ?? 0);
      const precioFinal = precio * (1 - descuento / 100);

      // Registra métrica de venta por producto
      this.ecommerceMetricsService.recordStockUpdate(
        item.inventario.nombre_producto,
        'sale',
        'success',
        item.cantidad,
      );

      return {
        inventario_id: item.inventario.id,
        cantidad: item.cantidad,
        precio_unitario: Number(precioFinal.toFixed(2)),
      };
    });

    const pedido = await this.pedidosService.crear(
      {
        cliente_id: clienteId,
        nombre_cliente: dto.nombre_cliente,
        nit_cliente: dto.nit_cliente,
        direccion_entrega: dto.direccion_entrega,
        origen: 'ECOMMERCE',
        carrito_id: carrito.id,
        detalles,
      },
      usuarioId,
    );

    carrito.estado = 'CERRADO';
    carrito.actualizado_en = new Date();
    await this.carritoRepo.save(carrito);

    await this.logsService.registrar({
      pedidoId: pedido.id,
      accion: 'CHECKOUT_ECOMMERCE_COMPLETADO',
      realizadoPor: usuarioId,
      comentario:
        dto.comentario ?? `Checkout de carrito ${carrito.id} completado`,
    });

    this.logger.log({
      message: `Checkout completado para cliente ${clienteId} con pedido ${pedido.numero_pedido}`,
      service: 'ms-inventory',
      traceId: null,
    });

    return {
      mensaje: 'Checkout completado. Pedido generado automáticamente.',
      pedido,
    };
  }
}
