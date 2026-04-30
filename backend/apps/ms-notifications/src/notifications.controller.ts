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

  @EventPattern('payment.completed')
  async handlePaymentCompleted(@Payload() payload: any): Promise<void> {
    try {
      const to = payload.customerId;
      if (!to) {
        // nothing to send
        return;
      }

      const subject = `Pago confirmado - Pedido ${payload.orderId ?? ''}`;
      const text = `Tu pago por ${payload.amount ?? ''} ${payload.currency ?? ''} ha sido confirmado. Pedido: ${payload.orderId ?? ''}. Gracias por tu compra.`;
      const html = `<p>Hola,</p><p>Hemos recibido y confirmado tu pago por <strong>${payload.amount ?? ''} ${payload.currency ?? ''}</strong>.</p><p>Pedido: <strong>${payload.orderId ?? ''}</strong></p><p>Gracias por tu compra.</p>`;

      await this.notificationsService.sendEmail({
        to,
        subject,
        text,
        html,
      } as SendEmailDto);
    } catch (err) {
      // swallow to avoid crashing microservice
      console.error('Error sending payment confirmation email', err);
    }
  }
}
