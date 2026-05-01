import {
  BadRequestException,
  Injectable,
  Logger,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ClientProxy } from '@nestjs/microservices';
import { Repository } from 'typeorm';
import Stripe from 'stripe';
import { Inject } from '@nestjs/common';
import { firstValueFrom } from 'rxjs';
import { Payment, PaymentStatus } from '../domain/entitites/payment.entity';
import { PaymentSessionDto } from './dto/payment-session.dto';
import { ResourceNotFoundException } from '../exceptions/resource-not-found.exception';
import { ValidationFailedException } from '../exceptions/validation-failed.exception';

type StripeEvent = Stripe.Event;

@Injectable()
export class PaymentsService {
  // Logs de exito en payments; los errores se normalizan con excepciones tipadas.
  private readonly logger = new Logger(PaymentsService.name);
  private readonly stripe: Stripe;

  constructor(
    @InjectRepository(Payment, 'payments')
    private readonly paymentRepository: Repository<Payment>,
    @Inject('NOTIFICATIONS_SERVICE')
    private readonly notificationsClient: ClientProxy,
  ) {
    const stripeKey = process.env.STRIPE_KEY?.trim();
    if (!stripeKey) {
      throw new InternalServerErrorException(
        'STRIPE_KEY no configurada para ms-inventory',
      );
    }

    this.stripe = new Stripe(stripeKey, {
      apiVersion: '2025-08-27.basil' as any,
    });
  }

  async createPaymentSession(paymentSessionDto: PaymentSessionDto) {
    const { items, currency, orderId, customerId } = paymentSessionDto;

    if (!items?.length) {
      throw new ValidationFailedException('Items are required');
    }

    const lineItems = items.map((item) => ({
      price_data: {
        currency: currency.toLowerCase(),
        product_data: { name: item.name },
        unit_amount: Math.round(item.price * 100),
      },
      quantity: item.quantity,
    }));

    const totalAmount = items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0,
    );

    const successUrl =
      process.env.STRIPE_SUCCESS_URL ??
      'http://localhost:5173/payment/success';
    const cancelUrl =
      process.env.STRIPE_CANCEL_URL ??
      'http://localhost:5173/payment/cancel';

    const successUrlWithSession = successUrl.includes('{CHECKOUT_SESSION_ID}')
      ? successUrl
      : `${successUrl}${successUrl.includes('?') ? '&' : '?'}session_id={CHECKOUT_SESSION_ID}`;

    const sessionData: Stripe.Checkout.SessionCreateParams = {
      payment_intent_data: {
        metadata: {
          orderId,
        },
      },
      line_items: lineItems,
      mode: 'payment',
      success_url: successUrlWithSession,
      cancel_url: cancelUrl,
      metadata: customerId ? { customerId } : undefined,
    };

    if (customerId && customerId.includes('@')) {
      sessionData.customer_email = customerId;
    }

    const session = await this.stripe.checkout.sessions.create(sessionData);

    const payment = this.paymentRepository.create({
      orderId,
      customerId,
      stripeSessionId: session.id,
      amount: totalAmount,
      currency,
      status: PaymentStatus.PENDING,
      metadata: { items },
    });

    await this.paymentRepository.save(payment);

    this.logger.log({
      message: `Payment session created in ms-inventory for order ${orderId}: ${session.id}`,
      service: 'ms-inventory',
      traceId: null,
    });

    return { id: session.id, url: session.url, orderId };
  }

  async getPaymentStatus(orderId: string) {
    const payment = await this.paymentRepository.findOne({ where: { orderId } });
    if (!payment) {
      throw new ResourceNotFoundException('Payment', 'orderId', orderId);
    }

    return payment;
  }

  async getPaymentBySession(sessionId: string) {
    let payment = await this.paymentRepository.findOne({
      where: { stripeSessionId: sessionId },
    });

    if (!payment) {
      throw new ResourceNotFoundException('Payment', 'stripeSessionId', sessionId);
    }

    payment = await this.syncPaymentFromStripeIfPaid(payment);

    return payment;
  }

  private async syncPaymentFromStripeIfPaid(payment: Payment): Promise<Payment> {
    if (!payment?.stripeSessionId || payment.status === PaymentStatus.COMPLETED) {
      return payment;
    }

    try {
      const session = await this.stripe.checkout.sessions.retrieve(
        payment.stripeSessionId,
      );

      if (session.payment_status === 'paid') {
        payment.status = PaymentStatus.COMPLETED;
        payment.completedAt = new Date();

        if (session.payment_intent) {
          payment.stripePaymentIntentId =
            typeof session.payment_intent === 'string'
              ? session.payment_intent
              : session.payment_intent.id;
        }

        await this.paymentRepository.save(payment);

        this.notificationsClient.emit('payment.completed', {
          orderId: payment.orderId,
          paymentId: payment.id,
          amount: payment.amount,
          currency: payment.currency,
          customerId: payment.customerId,
        });

        this.logger.log({
          message: `Payment synced as COMPLETED from Stripe session ${payment.stripeSessionId}`,
          service: 'ms-inventory',
          traceId: null,
        });
      }
    } catch (error) {
      this.logger.warn({
        message: `Unable to sync payment ${payment.orderId} from Stripe: ${String(error)}`,
        service: 'ms-inventory',
        traceId: null,
      });
    }

    return payment;
  }

  async handleWebhook(event: StripeEvent) {
    this.logger.log({
      message: `Processing webhook event: ${event.type}`,
      service: 'ms-inventory',
      traceId: null,
    });

    switch (event.type) {
      case 'checkout.session.completed':
        return this.handlePaymentSuccess(event.data.object.id);
      case 'charge.succeeded':
        return this.handleChargeSucceeded(event.data.object);
      case 'charge.refunded':
        return this.handleRefund(event.data.object);
      default:
        this.logger.warn({
          message: `Unhandled webhook event: ${event.type}`,
          service: 'ms-inventory',
          traceId: null,
        });
        return null;
    }
  }

  private async handlePaymentSuccess(sessionId: string) {
    const session = await this.stripe.checkout.sessions.retrieve(sessionId);
    const payment = await this.paymentRepository.findOne({
      where: { stripeSessionId: sessionId },
    });

    if (!payment) {
      throw new BadRequestException('Payment not found');
    }

    payment.status = PaymentStatus.COMPLETED;
    payment.completedAt = new Date();

    if (session.payment_intent) {
      payment.stripePaymentIntentId =
        typeof session.payment_intent === 'string'
          ? session.payment_intent
          : session.payment_intent.id;
    }

    await this.paymentRepository.save(payment);

    this.notificationsClient.emit('payment.completed', {
      orderId: payment.orderId,
      paymentId: payment.id,
      amount: payment.amount,
      currency: payment.currency,
      customerId: payment.customerId,
    });

    this.logger.log({
      message: `Payment completed for order ${payment.orderId}`,
      service: 'ms-inventory',
      traceId: null,
    });
    return payment;
  }

  private async handleChargeSucceeded(chargeData: any) {
    let payment = await this.paymentRepository.findOne({
      where: { stripePaymentIntentId: chargeData.payment_intent },
    });

    if (!payment) {
      payment = this.paymentRepository.create({
        orderId: `TEST-ORDER-${chargeData.id.substring(0, 8)}`,
        customerId: chargeData.metadata?.customerId || 'test-customer',
        stripeSessionId: `session-${chargeData.id.substring(0, 8)}`,
        stripePaymentIntentId: chargeData.payment_intent,
        amount: chargeData.amount / 100,
        currency: chargeData.currency.toUpperCase(),
        status: PaymentStatus.COMPLETED,
        completedAt: new Date(),
      });
    } else {
      payment.status = PaymentStatus.COMPLETED;
      payment.completedAt = new Date();
    }

    await this.paymentRepository.save(payment);
    return payment;
  }

  private async handleRefund(chargeData: any) {
    const payment = await this.paymentRepository.findOne({
      where: { stripePaymentIntentId: chargeData.payment_intent },
    });

    if (!payment) {
      return null;
    }

    payment.status = PaymentStatus.REFUNDED;
    await this.paymentRepository.save(payment);

    this.notificationsClient.emit('payment.refunded', {
      orderId: payment.orderId,
      paymentId: payment.id,
      amount: payment.amount,
    });

    return payment;
  }

  async parseWebhookEvent(body: Buffer | string | object, sig?: string) {
    const webhookSecret = process.env.WEBHOOK_SECRET?.trim();

    if (body instanceof Buffer) {
      if (!sig) {
        throw new ValidationFailedException('Stripe signature not provided');
      }

      if (!webhookSecret) {
        throw new InternalServerErrorException('WEBHOOK_SECRET no configurado');
      }

      return this.stripe.webhooks.constructEvent(body, sig, webhookSecret);
    }

    if (typeof body === 'string') {
      return JSON.parse(body) as StripeEvent;
    }

    return body as StripeEvent;
  }

  async sendNotificationEmail(payload: {
    to: string;
    subject: string;
    text: string;
    html: string;
  }) {
    return firstValueFrom(
      this.notificationsClient.send('notifications.email.send', payload),
    );
  }
}