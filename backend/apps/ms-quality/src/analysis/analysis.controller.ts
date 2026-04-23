import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AnalyzeBatchDto } from './dto/analyze-batch.dto';
import { ReleaseBatchDto } from './dto/release-batch.dto';
import { AnalysisService } from './analysis.service';

@Controller()
/**
 * Controlador de análisis en Quality.
 * Recibe eventos NATS para registrar resultados de análisis y liberar lotes aprobados.
 */
export class AnalysisController {
  private readonly logger = new Logger(AnalysisController.name);
  private readonly serviceName = 'ms-quality';

  constructor(private readonly analysisService: AnalysisService) {}

  // Extrae traceId si viene en el payload para correlacion de logs.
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

  private async handleNatsRequest<T>(
    pattern: string,
    payload: unknown,
    handler: () => Promise<T> | T,
  ): Promise<T> {
    // Wrapper comun: recibida -> completada | error + debug.
    const traceId = this.extractTraceId(payload);

    // INFO: marca de inicio por pattern.
    this.logger.log({
      message: `Solicitud recibida: ${pattern}`,
      service: this.serviceName,
      traceId,
    });

    try {
      const result = await handler();

      // INFO: marca de fin exitoso.
      this.logger.log({
        message: `Solicitud completada exitosamente: ${pattern}`,
        service: this.serviceName,
        traceId,
      });

      return result;
    } catch (error) {
      // ERROR: fallo funcional o tecnico durante el procesamiento.
      this.logger.error({
        message: `Error al procesar solicitud: ${pattern}`,
        service: this.serviceName,
        traceId,
        error: error instanceof Error ? error.message : String(error),
      });

      // DEBUG: stack para diagnostico detallado.
      this.logger.debug({
        message: `Stack trace para ${pattern}`,
        service: this.serviceName,
        traceId,
        stack: error instanceof Error ? error.stack : String(error),
      });

      throw error;
    }
  }

  @MessagePattern('quality.batches.analyze')
  analyzeBatch(@Payload() payload: AnalyzeBatchDto) {
    return this.handleNatsRequest('quality.batches.analyze', payload, () =>
      this.analysisService.analyzeBatch(payload),
    );
  }

  @MessagePattern('quality.batches.release')
  releaseBatch(@Payload() payload: ReleaseBatchDto) {
    return this.handleNatsRequest('quality.batches.release', payload, () =>
      this.analysisService.releaseBatch(payload),
    );
  }
}
