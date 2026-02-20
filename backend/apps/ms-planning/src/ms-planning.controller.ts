import { Controller, Get } from '@nestjs/common';
import { PlanningService } from './ms-planning.service';
import { Body, Post } from '@nestjs/common';
import { CreatePlanificacionDto } from './domain/dto/crearPlanificacion.dto';




@Controller('planning')
export class PlanningController {

  constructor(private readonly planningService: PlanningService) {}

  @Post()
  create(@Body() dto: CreatePlanificacionDto) {
    const userId = 1; // temporal
    return this.planningService.create(dto, userId);
  }
}
