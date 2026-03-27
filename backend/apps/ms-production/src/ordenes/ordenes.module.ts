import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { OrdenesController } from './ordenes.controller';
import { OrdenesService } from './ordenes.service';
import { OrdenProduccion } from './entities/orden.entity';
import { Lote } from '../lotes/entities/lote.entity';
import { LogsModule } from '../log/logs.module'; // ← necesario para inyectar LogsService

@Module({
  imports: [
    TypeOrmModule.forFeature([OrdenProduccion, Lote]),
    ScheduleModule.forRoot(), // Necesario para el @Cron job
    LogsModule, // Necesario para usar LogsService en OrdenesService
  ],
  controllers: [OrdenesController],
  providers: [OrdenesService],
})
export class OrdenesModule {}