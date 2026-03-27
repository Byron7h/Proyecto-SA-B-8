import { Module } from '@nestjs/common';
import { NatsModule } from '../transports/nats/nats.module';
import { TicketsController } from './tickets.controller';

/**
 * Módulo HTTP de tickets en API Gateway.
 * Registra controller y acceso al transporte NATS.
 */
@Module({
  imports: [NatsModule],
  controllers: [TicketsController],
})
export class TicketsModule {}
