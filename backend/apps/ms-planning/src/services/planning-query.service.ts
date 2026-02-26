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

    async obtenerLogs() {
        return await this.logRepo.find({
            relations: ['orden', 'estado_anterior', 'estado_nuevo'],
            order: { fecha_registro: 'DESC' },
        });
    }
}