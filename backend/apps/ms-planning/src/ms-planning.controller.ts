import { Controller} from '@nestjs/common';
import { PlanningService } from './ms-planning.service';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { CreatePlanificacionDto } from './domain/dto/crearPlanificacion.dto';



@Controller()
export class PlanningController {
  constructor(private readonly planningService: PlanningService) {}

  @MessagePattern('planning.create')
  create(@Payload() data: { dto: CreatePlanificacionDto; userId: number }) {
    return this.planningService.create(data.dto, data.userId);
  }

  @MessagePattern('planning.modificar')
  modificar(@Payload() data: { id: number; userId: number }) {
    return this.planningService.modificarPlanificacion(data.id, data.userId);
  }

  @MessagePattern('planning.enviarProduccion')
  enviarProduccion(@Payload() data: { id: number; userId: number }) {
    return this.planningService.enviarAProduccion(data.id, data.userId);
  }

  @MessagePattern('planning.guardarModificacion')
  guardarModificacion(@Payload() data: { id: number; dto: CreatePlanificacionDto; userId: number }) {
    return this.planningService.guardarModificacion(data.id, data.dto, data.userId);
  }

  @MessagePattern('planning.caducadas')
  findCaducadas() {
    return this.planningService.buscarCaducadas();
  }

  @MessagePattern('planning.generarNueva')
  generarNueva(data: any) {
    return this.planningService.generarNueva(data.id);
  }

  @MessagePattern('planning.eliminar')
eliminar(@Payload() data: { id: number }) {
  return this.planningService.eliminar(data.id);
}
}
