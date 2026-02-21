import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { OrdenesController } from './ordenes.controller';
import { OrdenesService } from './ordenes.service';
import { OrdenProduccion } from './entities/orden.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([OrdenProduccion]),
    ScheduleModule.forRoot(), // Necesario para el @Cron job
  ],
  controllers: [OrdenesController],
  providers: [OrdenesService],
})
export class OrdenesModule {}
