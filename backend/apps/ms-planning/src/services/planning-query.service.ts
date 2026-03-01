import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Not, Repository } from 'typeorm';
import { RpcException } from '@nestjs/microservices';
import { Planificacion } from '../domain/entities/planificacion.entity';
import { ESTADOS } from '../domain/constants/estados.constants';
import { Estado } from '../domain/entities/estado.entity';
import { LogPlanificacion } from '../domain/entities/log_planificacion.entity';

@Injectable()
export class PlanningQueryService {


    // Inyeccion de dependencias
    constructor(
        @InjectRepository(Planificacion)
        private readonly planificacionRepo: Repository<Planificacion>,

        @InjectRepository(Estado)
        private readonly estadoRepo: Repository<Estado>,

        @InjectRepository(LogPlanificacion)
        private readonly logRepo: Repository<LogPlanificacion>,
    ) {}

    
    private async actualizarCaducadas() {
        const hoy = new Date();

        const estadoCaducada = await this.estadoRepo.findOne({
            where: { estado: 'caducada' },
        });

        const estadoEliminada = await this.estadoRepo.findOne({
            where: { estado: 'eliminada' },
        });

        if (!estadoCaducada || !estadoEliminada) return;

        await this.planificacionRepo
        .createQueryBuilder()
        .update(Planificacion)
        .set({ estado: { id: estadoCaducada.id } as any })
        .where('fecha_vencimiento IS NOT NULL')
        .andWhere('fecha_vencimiento < :hoy', { hoy })
        .andWhere('estado_id != :caducadaId', { caducadaId: estadoCaducada.id })
        .andWhere('estado_id != :eliminadaId', { eliminadaId: estadoEliminada.id })
        .execute();
    }

    async buscarCaducadas() {
        await this.actualizarCaducadas();

        return this.planificacionRepo.find({
            where: {
            estado: { estado: 'caducada' },
        },
            relations: ['estado'],
        });
    }

    async obtenerCreadas() {
        return await this.planificacionRepo.find({
            relations: ['estado'],
            where: {
                estado: { estado: ESTADOS.CREADA },
            },
            order: { fecha_creacion: 'DESC' },
        });
    }

    async obtenerActivas() {
        await this.actualizarCaducadas();

        return await this.planificacionRepo.find({
            relations: ['estado'],
            where: {
                estado: {
                    estado: In([
                        ESTADOS.CREADA,
                        ESTADOS.MODIFICANDO,
                        ESTADOS.PARA_PRODUCIR,
                    ]),
                },
            },
            order: { fecha_creacion: 'DESC' },
        });
    }

    async obtenerPorId(id: number) {
        const orden = await this.planificacionRepo.findOne({
            where: { id },
            relations: ['estado'],
        });

        if (!orden) {
            throw new RpcException({
                statusCode: 404,
                message: 'Orden no encontrada',
            });
        }

        return orden;
    }

    async obtenerEnProduccion() {
        return await this.planificacionRepo.find({
            relations: ['estado'],
            where: {
                estado: { estado: ESTADOS.PARA_PRODUCIR },
            },
            order: { fecha_creacion: 'DESC' },
        });
    }

    async obtenerLogs(filtros?: { usuario?: number; fechaInicio?: string; fechaFin?: string; accion?: string }) {
        const qb = this.logRepo.createQueryBuilder('log')
            .leftJoinAndSelect('log.orden', 'orden')
            .leftJoinAndSelect('log.estado_anterior', 'estado_anterior')
            .leftJoinAndSelect('log.estado_nuevo', 'estado_nuevo');

        if (filtros?.usuario) {
            qb.andWhere('log.realizado_por = :usuario', { usuario: filtros.usuario });
        }

        if (filtros?.fechaInicio) {
            qb.andWhere('log.fecha_registro >= :fechaInicio', { fechaInicio: filtros.fechaInicio });
        }

        if (filtros?.fechaFin) {
            const fin = new Date(filtros.fechaFin);
            fin.setDate(fin.getDate() + 1);
            qb.andWhere('log.fecha_registro < :fechaFin', { fechaFin: fin.toISOString().split('T')[0] });
        }

        if (filtros?.accion) {
            qb.andWhere('log.accion = :accion', { accion: filtros.accion });
        }

        qb.orderBy('log.fecha_registro', 'DESC');

        return await qb.getMany();
    }
}