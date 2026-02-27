import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { LogInventario } from '../domain/entitites/logInventario.entity';

interface RegistrarLogDto {
  entidad: string;
  entidadId: number;
  accion: string;
  estadoAnterior?: string;
  estadoNuevo?: string;
  realizadoPor: number;
  comentario?: string;
}

@Injectable()
export class LogsService {
  constructor(
    @InjectRepository(LogInventario)
    private readonly logRepo: Repository<LogInventario>,
  ) {}

  async registrar(datos: RegistrarLogDto): Promise<void> {
    const log = this.logRepo.create({
      entidad: datos.entidad,
      entidad_id: datos.entidadId,
      accion: datos.accion,
      estado_anterior: datos.estadoAnterior ?? null,
      estado_nuevo: datos.estadoNuevo ?? null,
      realizado_por: datos.realizadoPor,
      comentario: datos.comentario ?? null,
    });
    await this.logRepo.save(log);
  }

  async obtenerLogs(filtros: {
    usuarioId?: number;
    fechaInicio?: string;
    fechaFin?: string;
    accion?: string;
  }): Promise<LogInventario[]> {
    const query = this.logRepo.createQueryBuilder('log');

    if (filtros.usuarioId) {
      query.andWhere('log.realizado_por = :usuarioId', {
        usuarioId: filtros.usuarioId,
      });
    }

    if (filtros.accion) {
      query.andWhere('log.accion = :accion', { accion: filtros.accion });
    }

    if (filtros.fechaInicio && filtros.fechaFin) {
      query.andWhere('log.fecha_registro BETWEEN :inicio AND :fin', {
        inicio: filtros.fechaInicio,
        fin: filtros.fechaFin,
      });
    }

    return query.orderBy('log.fecha_registro', 'DESC').getMany();
  }
}