import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { NotificationsClient } from './notifications.client';

const natsServers = (process.env.NATS_SERVERS ?? 'nats://localhost:4222')
  .split(',')
  .map((server) => server.trim());

@Module({
  imports: [
    ClientsModule.register([
      {
        name: 'MS_NOTIFICATIONS_CLIENT',
        transport: Transport.NATS,
        options: {
          servers: natsServers,
        },
      },
    ]),
  ],
  providers: [NotificationsClient],
  exports: [ClientsModule, NotificationsClient],
})
export class NotificationsModule {}
