import { Module } from '@nestjs/common';
import { MsUsersController } from './ms-users.controller';
import { MsUsersService } from './ms-users.service';
import { AuthModule } from './auth/auth.module';
import { DatabaseModule } from './database/database.module';
import { LogsModule } from './log/logs.module';
import { TicketsModule } from './tickets/tickets.module';
import { UsersModule } from './users/users.module';
import { PrometheusModule } from '@willsoto/nestjs-prometheus';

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
  providers: [MsUsersService],
})
export class MsUsersModule {}
