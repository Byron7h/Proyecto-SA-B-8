import { Controller} from '@nestjs/common';
import { PlanningService } from './ms-planning.service';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { CreatePlanificacionDto } from './domain/dto/crearPlanificacion.dto';



@Controller()
export class PlanningController {
  constructor(private readonly planningService: PlanningService) {}

  @MessagePattern('planning.create')
  create(@Payload() dto: any) {
    return this.planningService.create(dto, 1);
  }
}
