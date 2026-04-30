import { Injectable, Inject, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { MS_INVENTORY_SERVICE } from '../config/services';

export interface PaymentItem {
  name: string;
  price: number;
  quantity: number;
}

export interface PaymentSessionRequest {
  items: PaymentItem[];
  currency: string;
  orderId: string;
  customerId?: string;
}

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger('PaymentsService');

  constructor(
    @Inject(MS_INVENTORY_SERVICE) private paymentsService: ClientProxy,
  ) {}

  async createPaymentSession(data: PaymentSessionRequest) {
    try {
      this.logger.log(`Creating payment session for order: ${data.orderId}`);
      this.logger.debug(`Sending to NATS pattern payment.create payload: ${JSON.stringify(data)}`);
      const result = await firstValueFrom(
        this.paymentsService.send('payment.create', data),
      );

      return result;
    } catch (error) {
      this.logger.error(
        `Error creating payment session: ${error.message}`,
        error.stack,
      );
      throw new HttpException(
        'Error creating payment session',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async getPaymentStatus(orderId: string) {
    try {
      this.logger.log(`Getting payment status for order: ${orderId}`);

      const result = await firstValueFrom(
        this.paymentsService.send('payment.status', { orderId }),
      );

      return result;
    } catch (error) {
      this.logger.error(
        `Error getting payment status: ${error.message}`,
        error.stack,
      );
      throw new HttpException(
        'Error getting payment status',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async getPaymentBySession(sessionId: string) {
    try {
      this.logger.log(`Getting payment by session: ${sessionId}`);

      const result = await firstValueFrom(
        this.paymentsService.send('payment.session', { sessionId }),
      );

      return result;
    } catch (error) {
      this.logger.error(
        `Error getting payment by session: ${error.message}`,
        error.stack,
      );
      throw new HttpException(
        'Error getting payment by session',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
