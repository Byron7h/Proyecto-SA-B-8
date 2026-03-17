import { Module } from '@nestjs/common';
import { NatsModule } from '../transports/nats/nats.module';
import { QualityController } from './quality.controller';

@Module({
  imports: [NatsModule],
  controllers: [QualityController],
})
export class QualityModule {}
