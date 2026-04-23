import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { ListQualityLogsDto } from './dto/list-quality-logs.dto';
import { LogsService } from './logs.service';

@Controller()
/**
 * Controlador de auditoría de Quality.
 * Expone por NATS el listado de logs de actividad del microservicio.
 */
export class LogsController {
  private readonly logger = new Logger(LogsController.name);
  private readonly serviceName = 'ms-quality';

  constructor(private readonly logsService: LogsService) {}

  // Extrae traceId para mantener correlacion si el gateway lo envia.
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

  // Wrapper de observabilidad para patrones de auditoria.
  private async handleNatsRequest<T>(
    pattern: string,
    payload: unknown,
    handler: () => Promise<T> | T,
  ): Promise<T> {
    const traceId = this.extractTraceId(payload);

    // INFO: solicitud recibida.
    this.logger.log({
      message: `Solicitud recibida: ${pattern}`,
      service: this.serviceName,
      traceId,
    });

    try {
      const result = await handler();

      // INFO: solicitud completada.
      this.logger.log({
        message: `Solicitud completada exitosamente: ${pattern}`,
        service: this.serviceName,
        traceId,
      });

      return result;
    } catch (error) {
      // ERROR: fallo inesperado.
      this.logger.error({
        message: `Error al procesar solicitud: ${pattern}`,
        service: this.serviceName,
        traceId,
        error: error instanceof Error ? error.message : String(error),
      });

      // DEBUG: stack para troubleshooting.
      this.logger.debug({
        message: `Stack trace para ${pattern}`,
        service: this.serviceName,
        traceId,
        stack: error instanceof Error ? error.stack : String(error),
      });

      throw error;
    }
  }

  @MessagePattern('quality.logs.list')
  listLogs(@Payload() payload: ListQualityLogsDto) {
    return this.handleNatsRequest('quality.logs.list', payload, () =>
      this.logsService.listLogs(payload),
    );
  }
}
