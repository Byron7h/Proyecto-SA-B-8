import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { MsUsersModule } from './ms-users.module';
import { Transport } from '@nestjs/microservices';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const natsServers = (process.env.NATS_SERVERS ?? 'nats://localhost:4222')
    .split(',')
    .map((server) => server.trim());

  console.log('MS-USERS NATS servers:', natsServers);

  const app = await NestFactory.createMicroservice(MsUsersModule, {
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
