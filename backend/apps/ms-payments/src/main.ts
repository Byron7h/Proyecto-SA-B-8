import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { ValidationPipe, Logger } from '@nestjs/common';
import { json, raw } from 'express';
import { AppModule } from './app.module';
import { envs } from './config/envs';

async function bootstrap() {
  const logger = new Logger('PaymentMS');

  // Create app WITHOUT automatic body parsing
  const app = await NestFactory.create(AppModule, {
    bodyParser: false,
  });

  // Apply raw body parser FIRST for webhook verification
  app.use('/payments/webhook', raw({ type: 'application/json' }));
  
  // Apply JSON body parser for all other routes
  app.use(json());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  // Start REST server
  await app.listen(envs.port);
  logger.log(`REST Server running on port ${envs.port}`);

  // Connect as microservice to NATS
  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.NATS,
    options: {
      servers: envs.natsServers,
    },
  });

  await app.startAllMicroservices();
  logger.log('Microservice connected to NATS');
}

bootstrap().catch((error) => {
  console.error('Application startup failed:', error);
  process.exit(1);
});
