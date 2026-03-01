import { Injectable } from '@nestjs/common';
// import { Inject } from '@nestjs/common'; // ms-produccion
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike } from 'typeorm';
import { RpcException } from '@nestjs/microservices';
// import { ClientProxy } from '@nestjs/microservices'; // <-- ms-produccion

import { Planificacion } from '../domain/entities/planificacion.entity';
import { Estado } from '../domain/entities/estado.entity';
import { PlanificacionLogService } from '../ms-planning-log.service';
import { CreatePlanificacionDto } from '../domain/dto/crearPlanificacion.dto';
import { ESTADOS } from '../domain/constants/estados.constants';

@Injectable()
export class PlanningCommandService {

  // Inyeccion los repositorios y el servicio de logs
  constructor(
    @InjectRepository(Planificacion)
    private readonly planificacionRepo: Repository<Planificacion>, 

    @InjectRepository(Estado)
    private readonly estadoRepo: Repository<Estado>,

    private readonly logService: PlanificacionLogService,

    // ms-produccion exista:
    // @Inject('PRODUCCION_SERVICE')
    // private readonly produccionClient: ClientProxy,
  ) {}

  // ===============================
  // MÉTODOS PRIVADOS
  // ===============================

  private async buscarOrden(id: number): Promise<Planificacion> {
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

  private async obtenerEstado(nombre: string): Promise<Estado> {
    const estado = await this.estadoRepo.findOne({
      where: { estado: ILike(nombre) },
    });

    if (!estado) {
      throw new RpcException({
        statusCode: 500,
        message: `Estado ${nombre} no existe`,
      });
    }

    return estado;
  }

  // crear planificaciones
  async create(dto: CreatePlanificacionDto, userId: number) {
    try {
      // Validar que la fecha de vencimiento sea al menos mañana
      const hoy = new Date();
      const hoyStr = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
      const fechaStr = String(dto.fecha_vencimiento).split('T')[0];
      if (fechaStr <= hoyStr) {
        throw new RpcException({
          statusCode: 400,
          message: 'La fecha de vencimiento debe ser al menos el día de mañana',
        });
      }

      const year = new Date().getFullYear();
      const total = await this.planificacionRepo.count();
      //crear el numero de orden con el formato PLN-<total>-<year>
      const numeroOrden = `PLN-${total + 1}-${year}`;

      const estadoCreado = await this.obtenerEstado(ESTADOS.CREADA);

      const nuevaOrden = this.planificacionRepo.create({
        numero_orden: numeroOrden,
        descripcion: dto.descripcion,
        producto: dto.producto,
        cantidad: dto.cantidad,
        estado: estadoCreado,
        creado_por: userId,
        fecha_vencimiento: dto.fecha_vencimiento,
      });

      const ordenGuardada = await this.planificacionRepo.save(nuevaOrden);

      await this.logService.registrar({
        orden: ordenGuardada,
        estadoAnterior: null,
        estadoNuevo: estadoCreado,
        accion: 'CREACION',
        userId,
        comentario: 'Orden creada',
      });

      return ordenGuardada;
    } catch (error) {
      throw new RpcException({
        statusCode: 500,
        message: error.message || 'Error al crear la orden',
      });
    }
  }

  // metodo para enviar a produccion
  async enviarAProduccion(id: number, userId: number) {
    const orden = await this.buscarOrden(id);

    if (orden.estado.estado.toLowerCase() !== ESTADOS.CREADA) {
      throw new RpcException({
        statusCode: 400,
        message: 'Solo órdenes creadas pueden enviarse',
      });
    }

    const estadoProduccion = await this.obtenerEstado(
      ESTADOS.PARA_PRODUCIR,
    );

    const estadoAnterior = orden.estado;
    orden.estado = estadoProduccion;

    const ordenActualizada = await this.planificacionRepo.save(orden);

    await this.logService.registrar({
      orden: ordenActualizada,
      estadoAnterior,
      estadoNuevo: estadoProduccion,
      accion: 'CAMBIO_ESTADO',
      userId,
      comentario: 'Enviada a producción',
    });

    // =====================================================
    // EVENTO: Notificar a ms-produccion
    // =====================================================
    // this.produccionClient.emit('produccion.nuevaOrden', {
    //   ordenId: ordenActualizada.id,
    //   numeroOrden: ordenActualizada.numero_orden,
    //   producto: ordenActualizada.producto,
    //   cantidad: ordenActualizada.cantidad,
    //   descripcion: ordenActualizada.descripcion,
    //   enviadoPor: userId,
    //   fechaEnvio: new Date(),
    // });

    return ordenActualizada;
  }

  // ELIMINAR (CAMBIO DE ESTADO)
  async eliminar(id: number, userId: number) {
    const orden = await this.buscarOrden(id);

    const estadoAnterior = orden.estado; // guardar antes de cambiar

    const estadoEliminado = await this.obtenerEstado(
      ESTADOS.ELIMINADA,
    );

    orden.estado = estadoEliminado;

    await this.logService.registrar({
      orden: orden,
      estadoAnterior,
      estadoNuevo: estadoEliminado,
      accion: 'Eliminacion',
      userId,
      comentario: 'La orden ha sido marcada como eliminada',
    });


    return this.planificacionRepo.save(orden);
  }

  // INICIAR MODIFICACIÓN
  async iniciarModificacion(id: number, usuarioId: number) {
    const planificacion = await this.buscarOrden(id);

    const estadoActual = planificacion.estado.estado.toLowerCase();

    if (
      estadoActual === ESTADOS.ELIMINADA ||
      estadoActual === ESTADOS.CADUCADA ||
      estadoActual === ESTADOS.PARA_PRODUCIR
    ) {
      throw new RpcException({
        statusCode: 400,
        message:
          'No se puede modificar una orden eliminada, caducada o enviada a producción',
      });
    }

    const estadoModificando = await this.obtenerEstado(
      ESTADOS.MODIFICANDO,
    );

    const estadoAnterior = planificacion.estado;

    planificacion.estado = estadoModificando;

    await this.planificacionRepo.save(planificacion);

    await this.logService.registrar({
      orden: planificacion,
      estadoAnterior,
      estadoNuevo: estadoModificando,
      accion: 'INICIO_MODIFICACION',
      userId: usuarioId,
      comentario: 'La orden ha sido marcada como modificando',
    });

    return planificacion;
  }

  // GUARDAR MODIFICACIÓN

  async guardarModificacion(
    id: number,
    dto: CreatePlanificacionDto,
    usuarioId: number,
  ) {
    const planificacion = await this.buscarOrden(id);

    if (
      planificacion.estado.estado.toLowerCase() !==
      ESTADOS.MODIFICANDO
    ) {
      throw new RpcException({
        statusCode: 400,
        message: 'La orden no está en estado modificando',
      });
    }

    // Validar que la fecha de vencimiento sea al menos mañana
    if (dto.fecha_vencimiento) {
      const hoy = new Date();
      const hoyStr = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
      const fechaStr = String(dto.fecha_vencimiento).split('T')[0];
      if (fechaStr <= hoyStr) {
        throw new RpcException({
          statusCode: 400,
          message: 'La fecha de vencimiento debe ser al menos el día de mañana',
        });
      }
    }

    const estadoCreada = await this.obtenerEstado(
      ESTADOS.CREADA,
    );

    const estadoAnterior = planificacion.estado;

    Object.assign(planificacion, dto);

    planificacion.estado = estadoCreada;

    await this.planificacionRepo.save(planificacion);

    await this.logService.registrar({
      orden: planificacion,
      estadoAnterior,
      estadoNuevo: estadoCreada,
      accion: 'MODIFICACION_GUARDADA',
      userId: usuarioId,
      comentario:
        'La orden ha sido modificada y marcada como creada',
    });

    return planificacion;
  }


  
  async generarNuevaOrden(id: number, usuarioId: number) {
    const original = await this.buscarOrden(id);

    if (!original || original.estado.estado !== ESTADOS.CADUCADA) {
        throw new RpcException({
            statusCode: 400,
            message: 'Solo se puede generar una nueva orden a partir de una orden caducada',
        });
    }

    const estadoCreada = await this.obtenerEstado(ESTADOS.CREADA);

    // Generar nuevo numero de orden
    const total = await this.planificacionRepo.count();
    const year = new Date().getFullYear();
    const nuevoNumeroOrden = `PLN-${total + 1}-${year}`;

    const copia = this.planificacionRepo.create({
        numero_orden: nuevoNumeroOrden,
        descripcion: original.descripcion,
        producto: original.producto,
        cantidad: original.cantidad,
        creado_por: usuarioId, // <-- clave
        fecha_vencimiento: new Date(original.fecha_vencimiento.getTime() + 7 * 24 * 60 * 60 * 1000), // +7 días
        estado: estadoCreada,
    });

    const ordenGuardada = await this.planificacionRepo.save(copia);

    await this.logService.registrar({
        orden: ordenGuardada,
        estadoAnterior: null,
        estadoNuevo: estadoCreada,
        accion: 'GENERAR_NUEVA',
        userId: usuarioId,
        comentario: 'Orden generada a partir de orden caducada',
    });

    return ordenGuardada;
}
  
}