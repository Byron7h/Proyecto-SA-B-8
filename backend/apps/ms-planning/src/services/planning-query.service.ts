//solo consultas relacionadas con la busqueda de planificaciones, como buscar por estado, buscar caducadas, etc.
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Planificacion } from '../domain/entities/planificacion.entity';
import { ESTADOS } from '../domain/constants/estados.constants';
import { Estado } from '../domain/entities/estado.entity';

@Injectable()
export class PlanningQueryService {


    // Inyeccion de dependencias
    constructor(
        @InjectRepository(Planificacion)
        private readonly planificacionRepo: Repository<Planificacion>,

        @InjectRepository(Estado)
        private readonly estadoRepo: Repository<Estado>,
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
            estado: {
                    estado: ESTADOS.CREADA, 
                },
            },
            order: {
                fecha_creacion: 'DESC',
            },
        });
    }
  
}