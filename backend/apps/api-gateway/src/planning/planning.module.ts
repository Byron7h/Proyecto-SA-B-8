import { Module } from '@nestjs/common';
import { NatsModule } from '../transports/nats/nats.module';
import { PlanningController } from './planning.controller';

@Module({
  imports: [NatsModule],
  controllers: [PlanningController],
})
export class PlanningModule {}
