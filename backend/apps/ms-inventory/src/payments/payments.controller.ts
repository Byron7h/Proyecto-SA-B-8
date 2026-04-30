import { Controller, Get, Headers, Param, Post, Req, Logger } from '@nestjs/common';
import { Ctx, EventPattern, MessagePattern, Payload, NatsContext } from '@nestjs/microservices';
import { Request } from 'express';
import Stripe from 'stripe';
import { PaymentsService } from './payments.service';
import { PaymentSessionDto } from './dto/payment-session.dto';

interface RawBodyRequest extends Request {
  rawBody: Buffer;
}

@Controller('payments')
export class PaymentsController {
  private readonly logger = new Logger(PaymentsController.name);
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('webhook')
  async handleWebhook(
    @Req() req: RawBodyRequest,
    @Headers('stripe-signature') signature?: string,
  ) {
    const body = req.body;
    const event = await this.paymentsService.parseWebhookEvent(body, signature);
    return this.paymentsService.handleWebhook(event as Stripe.Event);
  }

  @Get('status/:orderId')
  async getPaymentStatus(@Param('orderId') orderId: string) {
    return this.paymentsService.getPaymentStatus(orderId);
  }

  @Get('session/:sessionId')
  async getPaymentBySession(@Param('sessionId') sessionId: string) {
    return this.paymentsService.getPaymentBySession(sessionId);
  }

  @MessagePattern('payment.create')
  async handleCreatePayment(@Payload() data: PaymentSessionDto, @Ctx() context?: NatsContext) {
    try {
      const args = context?.getArgs() || [];
      this.logger.log(`payment.create raw args: ${JSON.stringify(args)}`);
    } catch (err) {
      this.logger.warn(`Unable to stringify NATS args: ${String(err)}`);
    }
    this.logger.log(`payment.create payload: ${JSON.stringify(data)}`);
    return this.paymentsService.createPaymentSession(data);
  }

  @MessagePattern('payment.status')
  async handleGetPaymentStatus(@Payload() data: { orderId: string }) {
    return this.paymentsService.getPaymentStatus(data.orderId);
  }

  @MessagePattern('payment.session')
  async handleGetPaymentBySession(@Payload() data: { sessionId: string }) {
    return this.paymentsService.getPaymentBySession(data.sessionId);
  }

  @EventPattern('payment.notification.send')
  async handleSendNotification(
    @Payload()
    payload: { to: string; subject: string; text: string; html: string },
  ) {
    return this.paymentsService.sendNotificationEmail(payload);
  }
}