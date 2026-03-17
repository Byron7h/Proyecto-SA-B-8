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

@Controller('api/inventario')
export class InventarioController {
  constructor(
    @Inject('INVENTARIO_SERVICE')
    private readonly cliente: ClientProxy,
  ) {}

  // POST /inventario/trasladar
  @Post('trasladar')
  trasladar(@Body() dto: any) {
    return this.cliente.send('inventario.trasladar', {
      ...dto,
      usuarioId: 1, // temporal hasta conectar auth
    });
  }

  // GET /inventario/stock
  @Get('stock')
  obtenerStock() {
    return this.cliente.send('inventario.obtenerStock', {});
  }

  // GET /inventario/stock/bajo
  @Get('stock/bajo')
  obtenerBajoStock() {
    return this.cliente.send('inventario.bajoStock', {});
  }

  // POST /inventario/:id/notificar
  @Post(':id/notificar')
  notificarStock(@Param('id') id: number, @Body() body: { email?: string }) {
    return this.cliente.send('inventario.notificarStock', {
      inventarioId: Number(id),
      usuarioId: 1, // temporal hasta conectar auth
      email: body?.email,
    });
  }

  // POST /inventario/pedidos
  @Post('pedidos')
  crearPedido(@Body() dto: any) {
    return this.cliente.send('inventario.crearPedido', {
      dto,
      usuarioId: 1, // temporal hasta conectar auth
    });
  }

  // GET /inventario/pedidos
  @Get('pedidos')
  obtenerPedidos() {
    return this.cliente.send('inventario.obtenerPedidos', {});
  }

  // GET /inventario/pedidos/:id
  @Get('pedidos/:id')
  obtenerPedido(@Param('id') id: number) {
    return this.cliente.send('inventario.obtenerPedido', { id: Number(id) });
  }

  // PATCH /inventario/pedidos/:id/enviar
  @Patch('pedidos/:id/enviar')
  enviarPedido(@Param('id') id: number) {
    return this.cliente.send('inventario.enviarPedido', {
      id: Number(id),
      usuarioId: 1, // temporal hasta conectar auth
    });
  }

  // PATCH /inventario/pedidos/:id/finalizar
  @Patch('pedidos/:id/finalizar')
  finalizarPedido(@Param('id') id: number) {
    return this.cliente.send('inventario.finalizarPedido', {
      id: Number(id),
      usuarioId: 1, // temporal hasta conectar auth
    });
  }

  // GET /inventario/logs
  @Get('logs')
  obtenerLogs(
    @Query('usuarioId') usuarioId?: number,
    @Query('fechaInicio') fechaInicio?: string,
    @Query('fechaFin') fechaFin?: string,
    @Query('accion') accion?: string,
  ) {
    return this.cliente.send('inventario.logs', {
      usuarioId: usuarioId ? Number(usuarioId) : undefined,
      fechaInicio,
      fechaFin,
      accion,
    });
  }
}
