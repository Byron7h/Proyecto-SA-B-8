import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PlanningController } from './ms-planning.controller';
import { DatabaseModule } from './database/database.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Planificacion } from './domain/entities/planificacion.entity';
import { Estado } from './domain/entities/estado.entity';
import { LogPlanificacion } from './domain/entities/log_planificacion.entity';
import { PlanificacionLogService } from './ms-planning-log.service';
import { PlanningCommandService } from './services/planning-command.service';
import { PlanningQueryService } from './services/planning-query.service';


@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: 'apps/ms-planning/.env',
    }),

    DatabaseModule,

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

  ],
})
export class PlanningModule {}