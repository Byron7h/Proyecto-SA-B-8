import { Module } from '@nestjs/common';
import { NatsModule } from '../transports/nats/nats.module';
import { InventoryController } from './inventory.controller';
import { InventoryPublicController } from './inventory-public.controller';

@Module({
  imports: [NatsModule],
  controllers: [InventoryController, InventoryPublicController],
})
export class InventoryModule {}
