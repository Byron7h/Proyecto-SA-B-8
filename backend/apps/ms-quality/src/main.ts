import 'dotenv/config';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { Transport } from '@nestjs/microservices';
import { MsQualityModule } from './ms-quality.module';

async function bootstrap() {
  const natsServers = (process.env.NATS_SERVERS ?? 'nats://localhost:4222')
    .split(',')
    .map((server) => server.trim());

  const app = await NestFactory.createMicroservice(MsQualityModule, {
    transport: Transport.NATS,
    options: {
      servers: natsServers,
    },
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  await app.listen();
}
void bootstrap();
