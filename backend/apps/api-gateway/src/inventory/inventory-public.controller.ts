import { Controller, Get, Inject, Query } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { mapRpcError } from '../common/utils/rpc-error.util';
import { MS_INVENTORY_SERVICE } from '../config/services';

@Controller('catalogo')
export class InventoryPublicController {
  constructor(
    @Inject(MS_INVENTORY_SERVICE)
    private readonly msInventoryClient: ClientProxy,
  ) {}

  @Get()
  obtenerCatalogo(
    @Query('tipo') tipo?: string,
    @Query('q') q?: string,
  ): Promise<Record<string, unknown>> {
    return this.forward('inventario.catalogo', { tipo, q });
  }

  @Get('tipos')
  obtenerTiposProducto(): Promise<Record<string, unknown>> {
    return this.forward('inventario.catalogo.tipos', {});
  }

  private async forward(
    pattern: string,
    payload: object,
  ): Promise<Record<string, unknown>> {
    try {
      return await firstValueFrom(
        this.msInventoryClient.send<Record<string, unknown>>(pattern, payload),
      );
    } catch (error) {
      throw mapRpcError(error, 'Error al comunicarse con ms-inventory');
    }
  }
}
