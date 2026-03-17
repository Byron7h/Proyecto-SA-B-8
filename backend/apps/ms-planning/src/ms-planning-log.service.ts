import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { LogPlanificacion } from './domain/entities/log_planificacion.entity';

import { Planificacion } from './domain/entities/planificacion.entity';
import { Estado } from './domain/entities/estado.entity';

@Injectable()
export class PlanificacionLogService {
  constructor(
    @InjectRepository(LogPlanificacion)
    private readonly logRepo: Repository<LogPlanificacion>,
  ) {}

  async registrar({
    orden,
    estadoAnterior,
    estadoNuevo,
    accion,
    userId,
    comentario,
  }: {
    orden: Planificacion;
    estadoAnterior: Estado | null;
    estadoNuevo: Estado;
    accion: string;
    userId: number;
    comentario: string;
  }) {
    await this.logRepo.save({
      orden,
      estado_anterior: estadoAnterior,
      estado_nuevo: estadoNuevo,
      accion,
      realizado_por: userId,
      comentario,
    });
  }
}
