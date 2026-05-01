import { Module } from '@nestjs/common';
import { ApiGatewayController } from './api-gateway.controller';
import { ApiGatewayService } from './api-gateway.service';
import { AuthModule } from './auth/auth.module';
import { ProductionModule } from './production/production.module';
import { UsersModule } from './users/users.module';
import { PlanningModule } from './planning/planning.module';
import { InventoryModule } from './inventory/inventory.module';
import { QualityModule } from './quality/quality.module';
import { TicketsModule } from './tickets/tickets.module';
import { PaymentsModule } from './payments/payments.module';

@Module({
  imports: [
    AuthModule,
    UsersModule,
    PlanningModule,
    ProductionModule,
    InventoryModule,
    QualityModule,
    TicketsModule,
    PaymentsModule,
  ],
  controllers: [ApiGatewayController],
  providers: [ApiGatewayService],
})
export class ApiGatewayModule {}
