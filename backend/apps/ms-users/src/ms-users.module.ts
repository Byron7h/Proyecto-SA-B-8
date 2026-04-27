import { Module } from '@nestjs/common';
import { MsUsersController } from './ms-users.controller';
import { MsUsersService } from './ms-users.service';
import { AuthModule } from './auth/auth.module';
import { DatabaseModule } from './database/database.module';
import { LogsModule } from './log/logs.module';
import { TicketsModule } from './tickets/tickets.module';
import { UsersModule } from './users/users.module';
import { PrometheusModule } from '@willsoto/nestjs-prometheus';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { ObservabilityMetricsService } from './observability/observability-metrics.service';
import { ObservabilityInterceptor } from './observability/observability.interceptor';
import { TicketsMetricsService } from './observability/tickets-metrics.service';

@Module({
  imports: [
    // Endpoint HTTP para scraping de metricas por Prometheus.
    PrometheusModule.register({
      path: '/metrics',
      defaultMetrics: { enabled: true },
    }),
    DatabaseModule,
    AuthModule,
    LogsModule,
    UsersModule,
    TicketsModule,
  ],
  controllers: [MsUsersController],
  providers: [
    MsUsersService,
    ObservabilityMetricsService,
    TicketsMetricsService,
    {
      provide: APP_INTERCEPTOR,
      useClass: ObservabilityInterceptor,
    },
  ],
})
export class MsUsersModule {}
