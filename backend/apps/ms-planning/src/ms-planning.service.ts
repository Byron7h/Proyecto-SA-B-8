import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Planificacion } from './domain/entities/planificacion.entity';
import { Estado } from './domain/entities/estado.entity';
import { PlanificacionLogService } from './ms-planning-log.service';
import { CreatePlanificacionDto } from './domain/dto/crearPlanificacion.dto';
import { ILike } from 'typeorm';


@Injectable()
export class PlanningService {

  constructor(
    @InjectRepository(Planificacion)
    private readonly planificacionRepo: Repository<Planificacion>,

    @InjectRepository(Estado)
    private readonly estadoRepo: Repository<Estado>,

    private readonly logService: PlanificacionLogService,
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

    await this.logService.registrar({ orden: ordenGuardada, estadoAnterior: null, estadoNuevo: estadoCreado, accion: 'CREACION', userId,comentario: 'Orden creada',
  });

    return ordenGuardada;
  }

  private async buscarOrden(id: number): Promise<Planificacion> {
  const orden = await this.planificacionRepo.findOne({
    where: { id },
    relations: ['estado'],
  });

  if (!orden) {
    throw new Error('Orden no encontrada');
  }

  return orden;
}


async modificarPlanificacion(id: number, userId: number) {

  const orden = await this.planificacionRepo.findOne({
    where: { id },
    relations: ['estado'],
  });

  if (!orden) {
    throw new Error('Orden no encontrada');
  }

  if (orden.estado.estado.toLowerCase() !== 'creada') {
    throw new Error('Solo órdenes en estado creada pueden modificarse');
  }

  const estadoModificando = await this.estadoRepo.findOne({
    where: { estado: ILike('modificando') }
  });

  if (!estadoModificando) {
    throw new Error('Estado modificando no existe');
  }

  const estadoAnterior = orden.estado;

  orden.estado = estadoModificando;

  const ordenActualizada = await this.planificacionRepo.save(orden);

  await this.logService.registrar({ orden: ordenActualizada, estadoAnterior, estadoNuevo: estadoModificando, accion: 'CAMBIO_ESTADO', userId, comentario: 'Orden marcada como modificando',});

  return ordenActualizada;
}



async enviarAProduccion(id: number, userId: number) {

  const orden = await this.planificacionRepo.findOne({
    where: { id },
    relations: ['estado'],
  });

  if (!orden) {
    throw new Error('Orden no encontrada');
  }

  if (orden.estado.estado.toLowerCase() !== 'creada') {
    throw new Error('Solo órdenes en estado creada pueden enviarse a producción');
  }

  const estadoProduccion = await this.estadoRepo.findOne({
    where: { estado: ILike('para_producir') }
  });

  if (!estadoProduccion) {
    throw new Error('Estado para producir no existe');
  }

  const estadoAnterior = orden.estado;

  orden.estado = estadoProduccion;

  const ordenActualizada = await this.planificacionRepo.save(orden);

  await this.logService.registrar({ orden: ordenActualizada, estadoAnterior, estadoNuevo: estadoProduccion, accion: 'CAMBIO_ESTADO', userId, comentario: 'Orden enviada a producción',});

  return ordenActualizada;
}

  async iniciarModificacion(id: number, userId: number) {
  const orden = await this.planificacionRepo.findOne({
    where: { id },
    relations: ['estado'],
  });

  if (!orden) {
    throw new Error('Orden no encontrada');
  }

  if (orden.estado.estado.toLowerCase() !== 'creada') {
    throw new Error('Solo órdenes creadas pueden modificarse');
  }

  const estadoModificando = await this.estadoRepo.findOne({
    where: { estado: ILike('modificando') },
  });

  if (!estadoModificando) {
    throw new Error('Estado modificando no existe');
  }

  orden.estado = estadoModificando;

  const ordenActualizada = await this.planificacionRepo.save(orden);

  await this.logService.registrar({
    orden: ordenActualizada,
    estadoAnterior: orden.estado,
    estadoNuevo: estadoModificando,
    accion: 'INICIO_MODIFICACION',
    userId,
    comentario: 'Orden en modificación',
  });

  return ordenActualizada;
}



async guardarModificacion(id: number, dto: CreatePlanificacionDto, userId: number) {
  const orden = await this.planificacionRepo.findOne({
    where: { id },
    relations: ['estado'],
  });

  if (!orden) {
    throw new Error('Orden no encontrada');
  }

  if (orden.estado.estado.toLowerCase() !== 'modificando') {
    throw new Error('La orden no está en estado modificando');
  }

  // actualizar campos
  orden.descripcion = dto.descripcion;
  orden.producto = dto.producto;
  orden.cantidad = dto.cantidad;

  const estadoCreada = await this.estadoRepo.findOne({
    where: { estado: ILike('creada') },
  });

  if (!estadoCreada) {
    throw new Error('Estado creada no existe');
  }

  orden.estado = estadoCreada;

  const ordenActualizada = await this.planificacionRepo.save(orden);

  await this.logService.registrar({
    orden: ordenActualizada,
    estadoAnterior: orden.estado,
    estadoNuevo: estadoCreada,
    accion: 'FIN_MODIFICACION',
    userId,
    comentario: 'Modificación guardada',
  });

  return ordenActualizada;
}



  async buscarCaducadas() {
    const estadoCaducada = await this.estadoRepo.findOne({
      where: { estado: ILike('caducada') },
    });

    if (!estadoCaducada) {
      throw new Error('Estado caducada no existe');
    }

    return this.planificacionRepo.find({
      where: { estado: { id: estadoCaducada.id } },
      relations: ['estado'],
    });
  }

  async generarNueva(id: number) {
    const ordenVieja = await this.planificacionRepo.findOne({
      where: { id },
      relations: ['estado'],
    });

    if (!ordenVieja) {
      throw new Error('Orden no existe');
    }

    const estadoCreado = await this.estadoRepo.findOne({
      where: { estado: ILike('creada') },
    });

    if (!estadoCreado) {
      throw new Error('Estado creada no existe');
    }

    const nuevaOrden = this.planificacionRepo.create({
      numero_orden: ordenVieja.numero_orden + '-R',
      descripcion: ordenVieja.descripcion,
      producto: ordenVieja.producto,
      cantidad: ordenVieja.cantidad,
      estado: estadoCreado,
      creado_por: ordenVieja.creado_por,
      
    });
  
    return this.planificacionRepo.save(nuevaOrden);
  }

  async eliminar(id: number) {
  const orden = await this.planificacionRepo.findOne({
    where: { id },
    relations: ['estado'],
  });

  if (!orden) {
    throw new Error('Orden no existe');
  }

  const estadoEliminado = await this.estadoRepo.findOne({
    where: { estado: ILike('eliminada') },
  });

  if (!estadoEliminado) {
    throw new Error('Estado eliminado no existe');
  }

  orden.estado = estadoEliminado;

  return this.planificacionRepo.save(orden);
}


    



}

