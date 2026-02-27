import { NestFactory } from '@nestjs/core';
import { MsInventarioModule } from './ms-inventory.module';
import { Transport } from '@nestjs/microservices';

async function bootstrap() {
  const app = await NestFactory.createMicroservice(MsInventarioModule, {
    transport: Transport.NATS,
    options: {
      servers: ['nats://localhost:4222'],
    },
  });

  await app.listen();
}
bootstrap();
