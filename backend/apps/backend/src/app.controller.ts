import { Controller, Post, Body, Inject, Patch, Param } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';

@Controller('planning')
export class PlanningController {
  constructor(
    @Inject('PLANNING_SERVICE')
    private readonly client: ClientProxy,
  ) {}

  @Post()
  create(@Body() dto: any) {
    return this.client.send('planning.create', {
      dto,
      userId: 1, // temporal hasta conectar auth
    });
  }

  @Patch(':id/modificar')
  modificar(@Param('id') id: number) {
    return this.client.send('planning.modificar', {
      id: Number(id),
      userId: 1,
    });
  }

  @Patch(':id/guardar')
  guardar(
  @Param('id') id: number,
  @Body() dto: any
  ) {
    return this.client.send('planning.guardarModificacion', {
      id: Number(id),
      dto,
      userId: 1,
    });
  }


  @Patch(':id/enviar-produccion')
  enviarProduccion(@Param('id') id: number) {
    return this.client.send('planning.enviarProduccion', {
      id: Number(id),
      userId: 1,
    });
  }
}