// ordenes.controller.ts
import { Controller } from '@nestjs/common';
import { MessagePattern, EventPattern, Payload } from '@nestjs/microservices';
import { OrdenesService } from './ordenes.service';

@Controller()
export class OrdenesController {
  constructor(private readonly ordenesService: OrdenesService) {}

  /**
   * @EventPattern vs @MessagePattern:
   * - @MessagePattern: espera una RESPUESTA (request-reply)
   * - @EventPattern: solo recibe el evento, no responde (fire-and-forget)
   *
   * Usamos EventPattern cuando Planificación nos avisa que hay nueva orden
   * porque Planificación no necesita respuesta inmediata.
   */
  @EventPattern('orden_enviada_a_produccion')
  recibirOrden(
    @Payload()
    data: {
      noOrden: string;
      descripcion: string;
      productoAProducir: string;
      cantidad: number;
      fechaLimite: string;
    },
  ) {
    return this.ordenesService.recibirOrden(data);
  }

  @MessagePattern({ cmd: 'get_ordenes_produccion' })
  findParaProducir() {
    return this.ordenesService.findParaProducir();
  }

  @MessagePattern({ cmd: 'get_ordenes_disponibles_para_lote' })
  findDisponiblesParaLote() {
    return this.ordenesService.findDisponiblesParaLote();
  }

  @MessagePattern({ cmd: 'iniciar_orden_produccion' })
  iniciar(
    @Payload() data: { id: number; usuarioId?: number; usuarioNombre?: string },
  ) {
    return this.ordenesService.iniciar(data.id, data.usuarioId, data.usuarioNombre);
  }

  @MessagePattern({ cmd: 'finalizar_orden_produccion' })
  finalizar(
    @Payload()
    data: {
      id: number;
      noLote?: string;
      comentario: string;
      usuarioId?: number;
      usuarioNombre?: string;
    },
  ) {
    return this.ordenesService.finalizar(data.id, {
      noLote: data.noLote,
      comentario: data.comentario,
    }, data.usuarioId, data.usuarioNombre);
  }
}
