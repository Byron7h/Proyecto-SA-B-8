import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { CreateLogDto } from './dto/create-log.dto';
import { LogsListLogsDto } from './dto/list-logs.dto';
import { LogsService } from './logs.service';

@Controller('logs')
/**
 * Controlador de auditoría del microservicio.
 * Permite registrar eventos de actividad y consultar el historial de logs.
 */
export class LogsController {
  private readonly logger = new Logger(LogsController.name);
  private readonly serviceName = 'ms-users';

  constructor(private readonly logsService: LogsService) {}

  // Extrae traceId para conservar correlacion cuando el gateway lo envia.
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

  // Trazabilidad uniforme para patrones NATS de auditoria.
  private async handleNatsRequest<T>(
    pattern: string,
    payload: unknown,
    handler: () => Promise<T> | T,
  ): Promise<T> {
    const traceId = this.extractTraceId(payload);

    // INFO: inicio.
    this.logger.log({
      message: `Solicitud recibida: ${pattern}`,
      service: this.serviceName,
      traceId,
    });

    try {
      const result = await handler();

      // INFO: fin exitoso.
      this.logger.log({
        message: `Solicitud completada exitosamente: ${pattern}`,
        service: this.serviceName,
        traceId,
      });

      return result;
    } catch (error) {
      // ERROR: evento no esperado.
      this.logger.error({
        message: `Error al procesar solicitud: ${pattern}`,
        service: this.serviceName,
        traceId,
        error: error instanceof Error ? error.message : String(error),
      });

      // DEBUG: stack de soporte tecnico.
      this.logger.debug({
        message: `Stack trace para ${pattern}`,
        service: this.serviceName,
        traceId,
        stack: error instanceof Error ? error.stack : String(error),
      });

      throw error;
    }
  }

  @MessagePattern('users.log.activity')
  async createLog(@Payload() payload: CreateLogDto) {
    return this.handleNatsRequest('users.log.activity', payload, async () => {
      await this.logsService.createLog(payload);
      return { success: true };
    });
  }

  @MessagePattern('users.log.list')
  listLogs(@Payload() payload: LogsListLogsDto) {
    return this.handleNatsRequest('users.log.list', payload, () =>
      this.logsService.listLogs(payload),
    );
  }
}
