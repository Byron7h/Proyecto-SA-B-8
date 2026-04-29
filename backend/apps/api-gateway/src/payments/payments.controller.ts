import {
  Controller,
  Post,
  Body,
  Get,
  Param,
  UseGuards,
  Logger,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { PaymentsService } from './payments.service';
import type { PaymentSessionRequest } from './payments.service';
import { AuthGuard } from '../auth/guards/auth.guard';
import { User } from '../auth/decorators/user.decorator';

@Controller('payments')
@UseGuards(AuthGuard)
export class PaymentsController {
  private readonly logger = new Logger('PaymentsController');

  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('create-session')
  @HttpCode(HttpStatus.CREATED)
  async createPaymentSession(
    @Body() paymentSessionRequest: PaymentSessionRequest,
    @User('id') userId: string,
  ) {
    this.logger.log(
      `User ${userId} creating payment session for order ${paymentSessionRequest.orderId}`,
    );

    return await this.paymentsService.createPaymentSession(
      paymentSessionRequest,
    );
  }

  @Get('status/:orderId')
  async getPaymentStatus(
    @Param('orderId') orderId: string,
    @User('id') userId: string,
  ) {
    this.logger.log(
      `User ${userId} checking payment status for order ${orderId}`,
    );

    return await this.paymentsService.getPaymentStatus(orderId);
  }
}
