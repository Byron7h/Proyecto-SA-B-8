import { Inject, Injectable, Logger, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import Stripe from 'stripe';
import { envs } from '../config/envs';
import { Payment, PaymentStatus } from '../domain/entities/payment.entity';
import { PaymentSessionDto } from './dto/payment-session.dto';
import { NATS_SERVICE } from '../config/services';
import { ClientProxy } from '@nestjs/microservices';

@Injectable()
export class PaymentsService {
  private readonly stripe: Stripe;
  private readonly logger = new Logger('PaymentsService');

  constructor(
    @InjectRepository(Payment)
    private readonly paymentRepository: Repository<Payment>,
    @Inject(NATS_SERVICE) private readonly natsClient: ClientProxy,
  ) {
    this.stripe = new Stripe(envs.stripeKey, {
      apiVersion: '2025-08-27.basil' as any,
    });
  }

  async createPaymentSession(paymentSessionDto: PaymentSessionDto) {
    try {
      const { items, currency, orderId, customerId } = paymentSessionDto;

      if (!items || items.length === 0) {
        throw new BadRequestException('Items are required');
      }

      const lineItems = items.map((item) => ({
        price_data: {
          currency: currency.toLowerCase(),
          product_data: {
            name: item.name,
          },
          unit_amount: Math.round(item.price * 100),
        },
        quantity: item.quantity,
      }));

      const totalAmount = items.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0,
      );

      const session = await this.stripe.checkout.sessions.create({
        payment_intent_data: {
          metadata: {
            orderId: orderId,
          },
        },
        line_items: lineItems,
        mode: 'payment',
        success_url: envs.stripeSuccessUrl,
        cancel_url: envs.stripeCancelUrl,
        customer_email: customerId,
      });

      // Save payment record to database
      const payment = this.paymentRepository.create({
        orderId,
        customerId,
        stripeSessionId: session.id,
        amount: totalAmount,
        currency,
        status: PaymentStatus.PENDING,
        metadata: {
          items,
        },
      });

      await this.paymentRepository.save(payment);

      this.logger.log(
        `Payment session created for order ${orderId}: ${session.id}`,
      );

      return {
        id: session.id,
        url: session.url,
        orderId,
      };
    } catch (error) {
      this.logger.error(`Error creating payment session: ${error.message}`);
      throw error;
    }
  }

  async handlePaymentSuccess(sessionId: string) {
    try {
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
        payment.stripePaymentIntentId = (
          typeof session.payment_intent === 'string'
            ? session.payment_intent
            : (session.payment_intent as any).id
        ) || undefined;
      }
      await this.paymentRepository.save(payment);

      // Emit event to notify other services
      this.natsClient.emit('payment.completed', {
        orderId: payment.orderId,
        paymentId: payment.id,
        amount: payment.amount,
        currency: payment.currency,
      });

      this.logger.log(`Payment completed for order ${payment.orderId}`);

      return payment;
    } catch (error) {
      this.logger.error(`Error handling payment success: ${error.message}`);
      throw error;
    }
  }

  async handlePaymentCancellation(sessionId: string) {
    try {
      const payment = await this.paymentRepository.findOne({
        where: { stripeSessionId: sessionId },
      });

      if (!payment) {
        throw new BadRequestException('Payment not found');
      }

      payment.status = PaymentStatus.CANCELLED;
      await this.paymentRepository.save(payment);

      // Emit event to notify other services
      this.natsClient.emit('payment.cancelled', {
        orderId: payment.orderId,
        paymentId: payment.id,
      });

      this.logger.log(`Payment cancelled for order ${payment.orderId}`);

      return payment;
    } catch (error) {
      this.logger.error(
        `Error handling payment cancellation: ${error.message}`,
      );
      throw error;
    }
  }

  async handleWebhook(event: any) {
    try {
      this.logger.log(`Processing webhook event: ${event.type}`);

      switch (event.type) {
        case 'checkout.session.completed':
          return await this.handlePaymentSuccess(event.data.object.id);
        
        // Handle test events from Stripe CLI
        case 'charge.succeeded':
          return await this.handleChargeSucceeded(event.data.object);
        
        case 'charge.refunded':
          return await this.handleRefund(event.data.object);
        
        default:
          this.logger.warn(`Unhandled webhook event: ${event.type}`);
      }
    } catch (error) {
      this.logger.error(`Error handling webhook: ${error.message}`);
      throw error;
    }
  }

  private async handleChargeSucceeded(chargeData: any) {
    try {
      this.logger.log(`Processing charge.succeeded for charge: ${chargeData.id}`);
      
      // For test events, create a payment if it doesn't exist
      let payment = await this.paymentRepository.findOne({
        where: { stripePaymentIntentId: chargeData.payment_intent },
      });

      if (!payment) {
        // Create a test payment record for demo purposes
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
        await this.paymentRepository.save(payment);
        this.logger.log(`Created test payment record for charge ${chargeData.id}`);
      } else {
        payment.status = PaymentStatus.COMPLETED;
        payment.completedAt = new Date();
        await this.paymentRepository.save(payment);
        this.logger.log(`Updated payment to COMPLETED for charge ${chargeData.id}`);
      }

      return payment;
    } catch (error) {
      this.logger.error(`Error handling charge.succeeded: ${error.message}`);
      throw error;
    }
  }

  private async handleRefund(chargeData: any) {
    try {
      const payment = await this.paymentRepository.findOne({
        where: { stripePaymentIntentId: chargeData.payment_intent },
      });

      if (payment) {
        payment.status = PaymentStatus.REFUNDED;
        await this.paymentRepository.save(payment);

        this.natsClient.emit('payment.refunded', {
          orderId: payment.orderId,
          paymentId: payment.id,
          amount: payment.amount,
        });

        this.logger.log(`Payment refunded for order ${payment.orderId}`);
      }
    } catch (error) {
      this.logger.error(`Error handling refund: ${error.message}`);
      throw error;
    }
  }

  async getPaymentStatus(orderId: string) {
    const payment = await this.paymentRepository.findOne({
      where: { orderId },
    });

    if (!payment) {
      throw new BadRequestException('Payment not found');
    }

    return payment;
  }
}
