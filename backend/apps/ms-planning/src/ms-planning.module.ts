import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
// import { ClientsModule, Transport } from '@nestjs/microservices'; // ms-produccion
import { PlanningController } from './ms-planning.controller';
import { DatabaseModule } from './database/database.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Planificacion } from './domain/entities/planificacion.entity';
import { Estado } from './domain/entities/estado.entity';
import { LogPlanificacion } from './domain/entities/log_planificacion.entity';
import { PlanificacionLogService } from './ms-planning-log.service';
import { PlanningCommandService } from './services/planning-command.service';
import { PlanningQueryService } from './services/planning-query.service';
import { PlanningCronService } from './services/planning-cron.service';


@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: 'apps/ms-planning/.env',
    }),

    ScheduleModule.forRoot(),

    DatabaseModule,

    // =====================================================
    // EVENTO A MS-PRODUCCION (descomentar cuando exista)
    // =====================================================
    // ClientsModule.register([
    //   {
    //     name: 'PRODUCCION_SERVICE',
    //     transport: Transport.NATS,
    //     options: {
    //       servers: ['nats://localhost:4222'],
    //     },
    //   },
    // ]),

    TypeOrmModule.forFeature([
      Planificacion,
      Estado,
      LogPlanificacion,
    ]),
  ],
  controllers: [PlanningController],
  providers: [
    PlanificacionLogService,
    PlanningCommandService,
    PlanningQueryService,
    PlanningCronService,
  ],
})
export class PlanningModule {}