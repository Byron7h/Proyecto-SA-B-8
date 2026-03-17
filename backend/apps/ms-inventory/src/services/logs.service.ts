import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { LogInventario } from '../domain/entitites/logInventario.entity';

interface RegistrarLogDto {
  inventarioId?: number;
  pedidoId?: number;
  accion: string;
  estadoAnteriorId?: number;
  estadoNuevoId?: number;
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
      inventario: datos.inventarioId
        ? ({ id: datos.inventarioId } as any)
        : null,
      pedido: datos.pedidoId ? ({ id: datos.pedidoId } as any) : null,
      accion: datos.accion,
      estado_anterior: datos.estadoAnteriorId
        ? ({ id: datos.estadoAnteriorId } as any)
        : null,
      estado_nuevo: datos.estadoNuevoId
        ? ({ id: datos.estadoNuevoId } as any)
        : null,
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
    const query = this.logRepo
      .createQueryBuilder('log')
      .leftJoinAndSelect('log.inventario', 'inventario')
      .leftJoinAndSelect('log.pedido', 'pedido')
      .leftJoinAndSelect('log.estado_anterior', 'estadoAnterior')
      .leftJoinAndSelect('log.estado_nuevo', 'estadoNuevo');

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
