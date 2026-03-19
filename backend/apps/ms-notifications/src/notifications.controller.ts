import { Controller } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { SendEmailDto } from './dto/send-email.dto';
import { NotificationsService } from './notifications.service';

@Controller()
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @EventPattern('notifications.email.send')
  async handleSendEmail(@Payload() payload: SendEmailDto): Promise<void> {
    await this.notificationsService.sendEmail(payload);
  }
}
