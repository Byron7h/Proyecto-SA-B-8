import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { MsInventarioModule } from './ms-inventory.module';
import { Transport } from '@nestjs/microservices';

const natsServers = (process.env.NATS_SERVERS ?? 'nats://localhost:4222')
  .split(',')
  .map((server) => server.trim());

async function bootstrap() {
  const app = await NestFactory.createMicroservice(MsInventarioModule, {
    transport: Transport.NATS,
    options: {
      servers: natsServers,
    },
  });

  await app.listen();
}
bootstrap();
