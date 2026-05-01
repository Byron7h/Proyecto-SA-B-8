import {
  Controller,
  Post,
  Body,
  Get,
  Param,
  Logger,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { PaymentsService } from './payments.service';
import type { PaymentSessionRequest } from './payments.service';

@Controller('payments')
export class PaymentsController {
  private readonly logger = new Logger('PaymentsController');

  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('create-session')
  @HttpCode(HttpStatus.CREATED)
  async createPaymentSession(
    @Body() paymentSessionRequest: PaymentSessionRequest,
  ) {
    this.logger.log(
      `Creating payment session for order ${paymentSessionRequest.orderId}`,
    );

    return await this.paymentsService.createPaymentSession(
      paymentSessionRequest,
    );
  }

  @Get('status/:orderId')
  async getPaymentStatus(
    @Param('orderId') orderId: string,
  ) {
    this.logger.log(`Checking payment status for order ${orderId}`);

    return await this.paymentsService.getPaymentStatus(orderId);
  }

  @Get('session/:sessionId')
  async getPaymentBySession(@Param('sessionId') sessionId: string) {
    this.logger.log(`Checking payment session ${sessionId}`);

    return await this.paymentsService.getPaymentBySession(sessionId);
  }
}
