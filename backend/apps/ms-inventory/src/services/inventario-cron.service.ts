import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, In, Repository } from 'typeorm';

import { Inventario } from '../domain/entitites/inventario.entity';
import { EstadoInventario } from '../domain/entitites/estadoInventario.entity';
import { LogsService } from './logs.service';

@Injectable()
export class InventarioCronService {
  private readonly logger = new Logger(InventarioCronService.name);

  constructor(
    @InjectRepository(Inventario)
    private readonly inventarioRepo: Repository<Inventario>,

    @InjectRepository(EstadoInventario)
    private readonly estadoRepo: Repository<EstadoInventario>,

    private readonly logsService: LogsService,
  ) {}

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
        this.logger.warn(
          'No se encontró el estado "Vencido" en la BD. Ejecuta el INSERT en estados_inventario.',
        );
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

      this.logger.log(
        `Cron completado: ${lotesVencidos.length} lote(s) marcado(s) como vencido(s)`,
      );
    } catch (error) {
      this.logger.error('Error en cron de lotes vencidos', error.stack);
    }
  }
}
