import { Controller } from '@nestjs/common';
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
  constructor(private readonly logsService: LogsService) {}

  @MessagePattern('users.log.activity')
  async createLog(@Payload() payload: CreateLogDto) {
    await this.logsService.createLog(payload);
    return { success: true };
  }

  @MessagePattern('users.log.list')
  listLogs(@Payload() payload: LogsListLogsDto) {
    return this.logsService.listLogs(payload);
  }
}
