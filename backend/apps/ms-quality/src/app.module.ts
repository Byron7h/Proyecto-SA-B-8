import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AnalysisController } from './analysis/analysis.controller';
import { AnalysisService } from './analysis/analysis.service';
import { BatchReferenceEntity } from './entities/batch-reference.entity';
import { QualityAnalysisEntity } from './entities/quality-analysis.entity';
import { QualityActivityLogEntity } from './entities/quality-activity-log.entity';
import { LogsController } from './log/logs.controller';
import { LogsService } from './log/logs.service';
import { SamplingController } from './sampling/sampling.controller';
import { SamplingService } from './sampling/sampling.service';
import { DatabaseModule } from './database/database.module';
import { PrometheusModule } from '@willsoto/nestjs-prometheus';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { ObservabilityMetricsService } from './observability/observability-metrics.service';
import { ObservabilityInterceptor } from './observability/observability.interceptor';

const natsServers = (process.env.NATS_SERVERS ?? 'nats://localhost:4222')
  .split(',')
  .map((server) => server.trim());

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    // Expone metricas base para scraping en /metrics.
    PrometheusModule.register({
      path: '/metrics',
      defaultMetrics: { enabled: true },
    }),
    DatabaseModule,
    TypeOrmModule.forFeature([
      BatchReferenceEntity,
      QualityAnalysisEntity,
      QualityActivityLogEntity,
    ]),
    ClientsModule.register([
      {
        name: 'QUALITY_NATS_CLIENT',
        transport: Transport.NATS,
        options: {
          servers: natsServers,
        },
      },
    ]),
  ],
  controllers: [SamplingController, AnalysisController, LogsController],
  providers: [
    SamplingService,
    AnalysisService,
    LogsService,
    ObservabilityMetricsService,
    {
      provide: APP_INTERCEPTOR,
      useClass: ObservabilityInterceptor,
    },
  ],
})
export class AppModule {}
