import { NestFactory } from '@nestjs/core';
import { PlanningModule } from './ms-planning.module';
import { Transport } from '@nestjs/microservices';

async function bootstrap() {
  const app = await NestFactory.createMicroservice(PlanningModule, {
    transport: Transport.NATS,
    options: {
      servers: ['nats://localhost:4222'],
    },
  });

  await app.listen();
}
bootstrap();
