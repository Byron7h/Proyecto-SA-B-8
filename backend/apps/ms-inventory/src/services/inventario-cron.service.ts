import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, In, Repository } from 'typeorm';

import { Inventario } from '../domain/entitites/inventario.entity';
import { EstadoInventario } from '../domain/entitites/estadoInventario.entity';
import { CarritoEcommerce } from '../domain/entitites/carritoEcommerce.entity';
import { LogsService } from './logs.service';

@Injectable()
export class InventarioCronService {
  private readonly logger = new Logger(InventarioCronService.name);

  constructor(
    @InjectRepository(Inventario)
    private readonly inventarioRepo: Repository<Inventario>,

    @InjectRepository(EstadoInventario)
    private readonly estadoRepo: Repository<EstadoInventario>,

    @InjectRepository(CarritoEcommerce)
    private readonly carritoRepo: Repository<CarritoEcommerce>,

    private readonly logsService: LogsService,
  ) {}
  /**
   * Cron job que se ejecuta cada 10 minutos.
   * Marca como ABANDONADO los carritos abiertos que no han sido actualizados en más de 1 hora.
   * Registra log CARRITO_ABANDONADO.
   */
  @Cron(CronExpression.EVERY_10_MINUTES)
  async marcarCarritosAbandonados() {
    this.logger.log('Ejecutando cron: verificando carritos abandonados...');
    try {
      const limite = new Date(Date.now() - 60 * 60 * 1000); // 1 hora atrás
      const carritos = await this.carritoRepo.find({
        where: {
          estado: 'ABIERTO',
          actualizado_en: In([null, undefined]) ? Not(null) : Not(''),
        },
      });
      const carritosAbandonados = carritos.filter(c => new Date(c.actualizado_en) < limite);
      if (carritosAbandonados.length === 0) {
        this.logger.log('Cron completado: no hay carritos abandonados nuevos');
        return;
      }
      for (const carrito of carritosAbandonados) {
        const estadoAnterior = carrito.estado;
        carrito.estado = 'ABANDONADO';
        await this.carritoRepo.save(carrito);
        await this.logsService.registrar({
          accion: 'CARRITO_ABANDONADO',
          realizadoPor: 0, // sistema automático
          comentario: `Carrito ${carrito.id} del cliente ${carrito.cliente_id} marcado como ABANDONADO automáticamente (última actualización: ${carrito.actualizado_en})`,
        });
      }
      this.logger.log(`Cron completado: ${carritosAbandonados.length} carrito(s) marcado(s) como ABANDONADO`);
    } catch (error) {
      this.logger.error('Error en cron de carritos abandonados', error.stack);
    }
  }

  /**
   * Cron job que se ejecuta todos los días a medianoche .
   * Busca lotes cuya fecha_vencimiento ya pasó y los marca como "Vencido".
   * Es una eliminación lógica el lote no se borra, solo cambia de estado.
   */
  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async marcarLotesVencidos() {
    this.logger.log('Ejecutando cron: verificando lotes vencidos...');

    try {
      const hoy = new Date();

      const estadoVencido = await this.estadoRepo.findOne({
        where: { estado: 'Vencido' },
      });

      if (!estadoVencido) {
        this.logger.warn('No se encontró el estado "Vencido" en la BD. Ejecuta el INSERT en estados_inventario.');
        return;
      }

      // Buscar lotes cuya fecha de vencimiento ya pasó y NO están ya marcados como Vencido o Agotado
      const lotesVencidos = await this.inventarioRepo
        .createQueryBuilder('inv')
        .leftJoinAndSelect('inv.estado', 'estado')
        .where('inv.fecha_vencimiento < :hoy', { hoy })
        .andWhere('estado.estado NOT IN (:...excluidos)', {
          excluidos: ['Vencido', 'Agotado'],
        })
        .getMany();

      if (lotesVencidos.length === 0) {
        this.logger.log('Cron completado: no hay lotes vencidos nuevos');
        return;
      }

      for (const lote of lotesVencidos) {
        const estadoAnteriorId = lote.estado?.id;

        lote.estado = estadoVencido;
        await this.inventarioRepo.save(lote);

        await this.logsService.registrar({
          inventarioId: lote.id,
          accion: 'LOTE_VENCIDO',
          estadoAnteriorId,
          estadoNuevoId: estadoVencido.id,
          realizadoPor: 0, // sistema automático
          comentario: `Lote ${lote.numero_lote} marcado como vencido automáticamente (venció el ${lote.fecha_vencimiento})`,
        });
      }

      this.logger.log(`Cron completado: ${lotesVencidos.length} lote(s) marcado(s) como vencido(s)`);
    } catch (error) {
      this.logger.error('Error en cron de lotes vencidos', error.stack);
    }
  }
}
