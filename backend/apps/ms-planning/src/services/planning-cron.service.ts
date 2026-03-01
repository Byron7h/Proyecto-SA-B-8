import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Planificacion } from '../domain/entities/planificacion.entity';
import { Estado } from '../domain/entities/estado.entity';

@Injectable()
export class PlanningCronService {
  private readonly logger = new Logger(PlanningCronService.name);

  constructor(
    @InjectRepository(Planificacion)
    private readonly planificacionRepo: Repository<Planificacion>,

    @InjectRepository(Estado)
    private readonly estadoRepo: Repository<Estado>,
  ) {}

  /**
   * Cron job que se ejecuta todos los días a medianoche (00:00)
   * Busca órdenes cuya fecha_vencimiento ya pasó y las marca como "caducada".
   */
  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async marcarOrdenesVencidas() {
    this.logger.log('Ejecutando cron: verificando órdenes vencidas...');

    try {
      const hoy = new Date();

      const estadoCaducada = await this.estadoRepo.findOne({
        where: { estado: 'caducada' },
      });

      const estadoEliminada = await this.estadoRepo.findOne({
        where: { estado: 'eliminada' },
      });

      if (!estadoCaducada || !estadoEliminada) {
        this.logger.warn('No se encontraron los estados "caducada" o "eliminada" en la BD');
        return;
      }

      const result = await this.planificacionRepo
        .createQueryBuilder()
        .update(Planificacion)
        .set({ estado: { id: estadoCaducada.id } as any })
        .where('fecha_vencimiento IS NOT NULL')
        .andWhere('fecha_vencimiento < :hoy', { hoy })
        .andWhere('estado_id != :caducadaId', { caducadaId: estadoCaducada.id })
        .andWhere('estado_id != :eliminadaId', { eliminadaId: estadoEliminada.id })
        .execute();

      const afectadas = result.affected ?? 0;

      if (afectadas > 0) {
        this.logger.log(`Cron completado: ${afectadas} orden(es) marcada(s) como caducada(s)`);
      } else {
        this.logger.log('Cron completado: no hay órdenes vencidas nuevas');
      }
    } catch (error) {
      this.logger.error('Error en cron de órdenes vencidas', error.stack);
    }
  }
}
