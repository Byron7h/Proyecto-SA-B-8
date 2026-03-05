import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import {
  MS_INVENTORY_SERVICE,
  MS_PLANNING_SERVICE,
  MS_PRODUCTION_SERVICE,
  MS_QUALITY_SERVICE,
  MS_USERS_SERVICE,
} from '../../config/services';

const natsServers = (process.env.NATS_SERVERS ?? 'nats://localhost:4222')
  .split(',')
  .map((server) => server.trim());

@Module({
  imports: [
    ClientsModule.register([
      {
        name: MS_USERS_SERVICE,
        transport: Transport.NATS,
        options: {
          servers: natsServers,
        },
      },
      {
        name: MS_PLANNING_SERVICE,
        transport: Transport.NATS,
        options: {
          servers: natsServers,
        },
      },
      {
        name: MS_PRODUCTION_SERVICE,
        transport: Transport.NATS,
        options: {
          servers: natsServers,
        },
      },
      {
        name: MS_INVENTORY_SERVICE,
        transport: Transport.NATS,
        options: {
          servers: natsServers,
        },
      },
      {
        name: MS_QUALITY_SERVICE,
        transport: Transport.NATS,
        options: {
          servers: natsServers,
        },
      },
    ]),
  ],
  exports: [ClientsModule],
})
export class NatsModule {}
