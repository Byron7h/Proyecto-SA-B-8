import { Controller, Post, Body, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';

@Controller('planning')
export class PlanningController {
  constructor(
    @Inject('PLANNING_SERVICE')
    private readonly client: ClientProxy,
  ) {}

  @Post()
  create(@Body() dto: any) {
    return this.client.send('planning.create', dto);
  }
}