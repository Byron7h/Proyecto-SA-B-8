/**
 * LOTES CONTROLLER
 * Escucha mensajes NATS del API Gateway para gestionar lotes.
 */

import { Controller } from '@nestjs/common';
import { MessagePattern, EventPattern, Payload } from '@nestjs/microservices';
import { LotesService } from './lotes.service';
import { CreateLoteDto, UpdateLoteDto, FinalizarLoteDto } from './dto/lote.dto';

@Controller()
export class LotesController {
  constructor(private readonly lotesService: LotesService) {}

  @MessagePattern({ cmd: 'create_lote' })
  create(
    @Payload() data: CreateLoteDto & { usuarioId?: number; usuarioNombre?: string },
  ) {
    return this.lotesService.create(data, data.usuarioId, data.usuarioNombre);
  }

  // Lotes visibles en el apartado (Creado, Modificado, Rechazado)
  @MessagePattern({ cmd: 'get_visible_lotes' })
  findVisible() {
    return this.lotesService.findVisible();
  }

  @MessagePattern({ cmd: 'get_all_lotes' })
  findAll() {
    return this.lotesService.findAll();
  }

  // Control de Calidad usará este para ver los lotes "Finalizado"
  @MessagePattern({ cmd: 'get_lotes_by_estado' })
  findByEstado(@Payload() data: { estado: string }) {
    return this.lotesService.findByEstado(data.estado);
  }

  @MessagePattern({ cmd: 'get_lote' })
  findOne(@Payload() data: { id: number }) {
    return this.lotesService.findOne(data.id);
  }

  @MessagePattern({ cmd: 'update_lote' })
  update(
    @Payload()
    data: {
      id: number;
      updateData: UpdateLoteDto;
      usuarioId?: number;
      usuarioNombre?: string;
    },
  ) {
    return this.lotesService.update(
      data.id,
      data.updateData,
      data.usuarioId,
      data.usuarioNombre,
    );
  }

  // Solo Supervisor de Producción (validado en el Gateway por JWT)
  @MessagePattern({ cmd: 'finalizar_lote' })
  finalizar(
    @Payload()
    data: {
      id: number;
      dto: FinalizarLoteDto;
      usuarioId?: number;
      usuarioNombre?: string;
    },
  ) {
    return this.lotesService.finalizar(
      data.id,
      data.dto,
      data.usuarioId,
      data.usuarioNombre,
    );
  }

  @MessagePattern({ cmd: 'delete_lote' })
  remove(
    @Payload() data: { id: number; usuarioId?: number; usuarioNombre?: string },
  ) {
    return this.lotesService.remove(data.id, data.usuarioId, data.usuarioNombre);
  }

  /**
   * Escucha el evento de rechazo emitido por ms-quality
   * Cambia el estado del lote a "Rechazado" y registra el motivo
   */
  @EventPattern('production.batches.reject.receive')
  rejectFromQuality(
    @Payload()
    data: {
      batchId: number;
      batchNumber: string;
      reason: string;
    },
  ) {
    return this.lotesService.rejectFromQuality(data);
  }

  /**
   * Esccucha el evento de aprobación emitido por ms-quality
   * Cambia el estado del lote a "Aprobado"
   */
  @EventPattern('production.batches.approved.receive')
  approveFromQuality(
    @Payload()
    data: {
      batchId: number;
      batchNumber: string;
      note?: string;
    },
  ) {
    return this.lotesService.approveFromQuality(data);
  }

  /**
   * Escucha evento de rechazo desde Control de Calidad (ms-quality)
   * Cuando un lote es rechazado, cambiamos su estado a "Rechazado" en Producción
   */
  @EventPattern('production.batches.reject.receive')
  handleBatchRejected(
    @Payload()
    data: {
      batchId: number;
      batchNumber?: string;
      reason?: string;
      performedBy?: number;
    },
  ) {
    return this.lotesService.rejectBatch(
      data.batchId,
      data.reason,
      data.performedBy,
    );
  }
}
