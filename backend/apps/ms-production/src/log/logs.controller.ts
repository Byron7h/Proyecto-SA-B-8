// logs.controller.ts
import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { LogsService } from './logs.service';

@Controller()
export class LogsController {
  constructor(private readonly logsService: LogsService) {}

  // Solo los administradores consultan logs (validado en el Gateway por rol)
  @MessagePattern({ cmd: 'get_logs_produccion' })
  findAll() {
    return this.logsService.findAll();
  }

  @MessagePattern({ cmd: 'get_logs_by_modulo' })
  findByModulo(@Payload() data: { modulo: string }) {
    return this.logsService.findByModulo(data.modulo);
  }
}
