import { Controller, Logger } from '@nestjs/common';
import { EventPattern, MessagePattern, Payload } from '@nestjs/microservices';
import { AssignBatchDto } from './dto/assign-batch.dto';
import { ListBatchesDto } from './dto/list-batches.dto';
import { NotifyBatchDto } from './dto/notify-batch.dto';
import { SamplingService } from './sampling.service';

@Controller()
/**
 * Controlador de muestreo en Quality.
 * Recibe eventos NATS para registrar lotes, listar lotes y asignarlos a análisis.
 */
export class SamplingController {
  private readonly logger = new Logger(SamplingController.name);
  private readonly serviceName = 'ms-quality';

  constructor(private readonly samplingService: SamplingService) {}

  // Extrae traceId para poder correlacionar solicitudes entre servicios.
  private extractTraceId(payload: unknown): string | null {
    if (!payload || typeof payload !== 'object') {
      return null;
    }

    if (!('traceId' in payload)) {
      return null;
    }

    const traceId = (payload as { traceId?: unknown }).traceId;
    return typeof traceId === 'string' && traceId.length > 0 ? traceId : null;
  }

  // Trazabilidad uniforme para todos los patterns de muestreo.
  private async handleNatsRequest<T>(
    pattern: string,
    payload: unknown,
    handler: () => Promise<T> | T,
  ): Promise<T> {
    const traceId = this.extractTraceId(payload);

    // INFO: inicio de procesamiento.
    this.logger.log({
      message: `Solicitud recibida: ${pattern}`,
      service: this.serviceName,
      traceId,
    });

    try {
      const result = await handler();

      // INFO: finalizacion exitosa.
      this.logger.log({
        message: `Solicitud completada exitosamente: ${pattern}`,
        service: this.serviceName,
        traceId,
      });

      return result;
    } catch (error) {
      // ERROR: problema al procesar la solicitud.
      this.logger.error({
        message: `Error al procesar solicitud: ${pattern}`,
        service: this.serviceName,
        traceId,
        error: error instanceof Error ? error.message : String(error),
      });

      // DEBUG: detalle tecnico con stack.
      this.logger.debug({
        message: `Stack trace para ${pattern}`,
        service: this.serviceName,
        traceId,
        stack: error instanceof Error ? error.stack : String(error),
      });

      throw error;
    }
  }

  @EventPattern('production.batches.finalized')
  handleBatchFinalized(@Payload() payload: NotifyBatchDto) {
    return this.handleNatsRequest('production.batches.finalized', payload, () =>
      this.samplingService.notifyBatch(payload),
    );
  }

  @MessagePattern('quality.batches.notify')
  notifyBatch(@Payload() payload: NotifyBatchDto) {
    return this.handleNatsRequest('quality.batches.notify', payload, () =>
      this.samplingService.notifyBatch(payload),
    );
  }

  @MessagePattern('quality.batches.list')
  listBatches(@Payload() payload: ListBatchesDto) {
    return this.handleNatsRequest('quality.batches.list', payload, () =>
      this.samplingService.listBatches(payload),
    );
  }

  @MessagePattern('quality.batches.assign')
  assignBatch(@Payload() payload: AssignBatchDto) {
    return this.handleNatsRequest('quality.batches.assign', payload, () =>
      this.samplingService.assignBatch(payload),
    );
  }
}
