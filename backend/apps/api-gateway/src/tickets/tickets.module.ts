import { Module } from '@nestjs/common';
import { NatsModule } from '../transports/nats/nats.module';
import { TicketsController } from './tickets.controller';

@Module({
  imports: [NatsModule],
  controllers: [TicketsController],
})
export class TicketsModule {}
