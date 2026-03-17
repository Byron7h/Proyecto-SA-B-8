import {
  Controller,
  Post,
  Body,
  Inject,
  Patch,
  Param,
  Get,
  Query,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';

@Controller('api/planning')
export class PlanningController {
  //enviar mensajes al microservicio planning.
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
  guardar(@Param('id') id: number, @Body() dto: any) {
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

  // Endpoint para obtener órdenes caducadas
  @Get('caducadas')
  findCaducadas() {
    return this.client.send('planning.caducadas', {});
  }

  // Endpoint para generar una nueva orden a partir de una existente

  @Post(':id/generar-nueva')
  generarNueva(@Param('id') id: number, @Body() body: { usuarioId: number }) {
    return this.client.send('planning.generarNueva', {
      id: Number(id),
      usuarioId: body.usuarioId,
    });
  }

  @Patch(':id/eliminar')
  eliminar(@Param('id') id: number) {
    return this.client.send('planning.eliminar', {
      id: Number(id),
      userId: 1,
    });
  }

  @Get('creadas')
  obtenerCreadas() {
    return this.client.send('planning.obtenerCreadas', {});
  }

  @Get('activas')
  obtenerActivas() {
    return this.client.send('planning.obtenerActivas', {});
  }

  @Get('en-produccion')
  obtenerEnProduccion() {
    return this.client.send('planning.enProduccion', {});
  }

  @Get('logs')
  obtenerLogs(
    @Query('usuario') usuario?: string,
    @Query('fechaInicio') fechaInicio?: string,
    @Query('fechaFin') fechaFin?: string,
    @Query('accion') accion?: string,
  ) {
    return this.client.send('planning.logs', {
      usuario: usuario ? Number(usuario) : undefined,
      fechaInicio,
      fechaFin,
      accion,
    });
  }

  @Get(':id')
  obtenerPorId(@Param('id') id: number) {
    return this.client.send('planning.obtenerPorId', { id: Number(id) });
  }
}
