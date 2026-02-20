import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Planificacion } from './domain/entities/planificacion.entity';
import { Estado } from './domain/entities/estado.entity';
import { LogPlanificacion } from './domain/entities/log_planificacion.entity';
import { CreatePlanificacionDto } from './domain/dto/crearPlanificacion.dto';
import { ILike } from 'typeorm';


@Injectable()
export class PlanningService {

  constructor(
    @InjectRepository(Planificacion)
    private readonly planificacionRepo: Repository<Planificacion>,

    @InjectRepository(Estado)
    private readonly estadoRepo: Repository<Estado>,

    @InjectRepository(LogPlanificacion)
    private readonly logRepo: Repository<LogPlanificacion>,
  ) {}

  async create(dto: CreatePlanificacionDto, userId: number) {

    const year = new Date().getFullYear();
    const total = await this.planificacionRepo.count();
    const numeroOrden = `PLN-${total + 1}-${year}`;
    const estadoCreado = await this.estadoRepo.findOne({
      where: { estado: ILike('creada') }
    });

    if (!estadoCreado) {
      throw new Error('Estado creada no existe');
    }

    const nuevaOrden = this.planificacionRepo.create({
      numero_orden: numeroOrden,
      descripcion: dto.descripcion,
      producto: dto.producto,
      cantidad: dto.cantidad,
      estado: estadoCreado,
      creado_por: userId,
    });

    const ordenGuardada = await this.planificacionRepo.save(nuevaOrden);

    await this.logRepo.save({
      orden: ordenGuardada,
      estado_anterior: null,
      estado_nuevo: estadoCreado,
      accion: 'CREACION',
      realizado_por: userId,
      comentario: 'Orden creada'
    });

    return ordenGuardada;
  }
}