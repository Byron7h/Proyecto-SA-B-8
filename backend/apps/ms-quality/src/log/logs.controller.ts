import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { ListQualityLogsDto } from './dto/list-quality-logs.dto';
import { LogsService } from './logs.service';

@Controller()
/**
 * Controlador de auditoría de Quality.
 * Expone por NATS el listado de logs de actividad del microservicio.
 */
export class LogsController {
  constructor(private readonly logsService: LogsService) {}

  @MessagePattern('quality.logs.list')
  listLogs(@Payload() payload: ListQualityLogsDto) {
    return this.logsService.listLogs(payload);
  }
}
