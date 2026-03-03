import { Module } from '@nestjs/common';
import { NatsModule } from '../transports/nats/nats.module';
import { ProductionController } from './production.controller';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [NatsModule, AuthModule],
  controllers: [ProductionController],
})
export class ProductionModule {}
