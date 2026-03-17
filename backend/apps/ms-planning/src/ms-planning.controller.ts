import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { CreatePlanificacionDto } from './domain/dto/crearPlanificacion.dto';
import { PlanningCommandService } from './services/planning-command.service';
import { PlanningQueryService } from './services/planning-query.service';

@Controller()
export class PlanningController {
  constructor(
    private readonly commandService: PlanningCommandService,
    private readonly queryService: PlanningQueryService,
  ) {}

  //crear planificacion
  @MessagePattern('planning.create')
  create(@Payload() data: { dto: CreatePlanificacionDto; userId: number }) {
    return this.commandService.create(data.dto, data.userId);
  }

  // Endpoint para obtener órdenes caducadas
  @MessagePattern('planning.caducadas')
  findCaducadas() {
    return this.queryService.buscarCaducadas();
  }

  // eliminar ordenes
  @MessagePattern('planning.eliminar')
  eliminar(@Payload() data: { id: number; userId: number }) {
    return this.commandService.eliminar(data.id, data.userId);
  }

  //enviar a produccion
  @MessagePattern('planning.enviarProduccion')
  enviarProduccion(@Payload() data: { id: number; userId: number }) {
    return this.commandService.enviarAProduccion(data.id, data.userId);
  }

  //modificar ordenes
  @MessagePattern('planning.modificar')
  modificar(@Payload() data: { id: number; userId: number }) {
    return this.commandService.iniciarModificacion(data.id, data.userId);
  }

  //generar nueva orden a partir de una existente
  @MessagePattern('planning.generarNueva')
  generarNueva(@Payload() data: any) {
    return this.commandService.generarNuevaOrden(data.id, data.usuarioId);
  }

  // guardar modificaciones
  @MessagePattern('planning.guardarModificacion')
  async guardarModificacion(data: any) {
    const { id, dto, userId } = data;
    return this.commandService.guardarModificacion(id, dto, userId);
  }

  @MessagePattern('planning.obtenerCreadas')
  obtenerCreadas() {
    return this.queryService.obtenerCreadas();
  }

  @MessagePattern('planning.obtenerActivas')
  obtenerActivas() {
    return this.queryService.obtenerActivas();
  }

  @MessagePattern('planning.obtenerPorId')
  obtenerPorId(@Payload() data: { id: number }) {
    return this.queryService.obtenerPorId(data.id);
  }

  @MessagePattern('planning.enProduccion')
  obtenerEnProduccion() {
    return this.queryService.obtenerEnProduccion();
  }

  @MessagePattern('planning.logs')
  obtenerLogs(
    @Payload()
    data: {
      usuario?: number;
      fechaInicio?: string;
      fechaFin?: string;
      accion?: string;
    },
  ) {
    return this.queryService.obtenerLogs(data);
  }
}
