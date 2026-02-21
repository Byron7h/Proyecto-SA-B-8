import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { CreateLogDto } from './dto/create-log.dto';
import { LogsService } from './logs.service';

@Controller('logs')
export class LogsController {
  constructor(private readonly logsService: LogsService) {}

  @MessagePattern('users.log.activity')
  async createLog(
    @Payload() payload: CreateLogDto,
  ): Promise<{ success: boolean }> {
    await this.logsService.createLog(payload);
    return { success: true };
  }
}
