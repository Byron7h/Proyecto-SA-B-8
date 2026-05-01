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
  private readonly serviceName = 'ms-inventory';
  constructor(private readonly paymentsService: PaymentsService) {}

  // Extrae traceId si el payload ya lo trae; queda listo para correlacion futura.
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

  // Wrapper estandar: recibida -> completada | error + debug.
  private async handleNatsRequest<T>(
    pattern: string,
    payload: unknown,
    handler: () => Promise<T> | T,
  ): Promise<T> {
    const traceId = this.extractTraceId(payload);

    this.logger.log({
      message: `Solicitud recibida: ${pattern}`,
      service: this.serviceName,
      traceId,
    });

    try {
      const result = await handler();

      this.logger.log({
        message: `Solicitud completada exitosamente: ${pattern}`,
        service: this.serviceName,
        traceId,
      });

      return result;
    } catch (error) {
      this.logger.error({
        message: `Error al procesar solicitud: ${pattern}`,
        service: this.serviceName,
        traceId,
        error: error instanceof Error ? error.message : String(error),
      });

      this.logger.debug({
        message: `Stack trace para ${pattern}`,
        service: this.serviceName,
        traceId,
        stack: error instanceof Error ? error.stack : String(error),
      });

      throw error;
    }
  }

  @Post('webhook')
  async handleWebhook(
    @Req() req: RawBodyRequest,
    @Headers('stripe-signature') signature?: string,
  ) {
    const body = req.body;

    return this.handleNatsRequest('payments.webhook', body, async () => {
      const event = await this.paymentsService.parseWebhookEvent(
        body,
        signature,
      );
      return this.paymentsService.handleWebhook(event as Stripe.Event);
    });
  }

  @Get('status/:orderId')
  async getPaymentStatus(@Param('orderId') orderId: string) {
    return this.handleNatsRequest(
      'payments.status.get',
      { orderId },
      () => this.paymentsService.getPaymentStatus(orderId),
    );
  }

  @Get('session/:sessionId')
  async getPaymentBySession(@Param('sessionId') sessionId: string) {
    return this.handleNatsRequest(
      'payments.session.get',
      { sessionId },
      () => this.paymentsService.getPaymentBySession(sessionId),
    );
  }

  @MessagePattern('payment.create')
  async handleCreatePayment(@Payload() data: PaymentSessionDto, @Ctx() context?: NatsContext) {
    const args = context?.getArgs() || [];

    return this.handleNatsRequest('payment.create', data, () => {
      try {
        this.logger.debug({
          message: 'NATS args recibidos para payment.create',
          service: this.serviceName,
          traceId: null,
          args,
        });
      } catch (error) {
        this.logger.warn({
          message: `No se pudieron serializar los args de NATS para payment.create: ${String(error)}`,
          service: this.serviceName,
          traceId: null,
        });
      }

      this.logger.log({
        message: 'Solicitud de creacion de pago recibida',
        service: this.serviceName,
        traceId: null,
      });

      return this.paymentsService.createPaymentSession(data);
    });
  }

  @MessagePattern('payment.status')
  async handleGetPaymentStatus(@Payload() data: { orderId: string }) {
    return this.handleNatsRequest('payment.status', data, () =>
      this.paymentsService.getPaymentStatus(data.orderId),
    );
  }

  @MessagePattern('payment.session')
  async handleGetPaymentBySession(@Payload() data: { sessionId: string }) {
    return this.handleNatsRequest('payment.session', data, () =>
      this.paymentsService.getPaymentBySession(data.sessionId),
    );
  }

  @EventPattern('payment.notification.send')
  async handleSendNotification(
    @Payload()
    payload: { to: string; subject: string; text: string; html: string },
  ) {
    return this.handleNatsRequest('payment.notification.send', payload, () =>
      this.paymentsService.sendNotificationEmail(payload),
    );
  }
}