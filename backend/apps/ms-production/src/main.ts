/**
 * MAIN.TS - Punto de entrada del microservicio de Producción
 *
 * En lugar de levantar un servidor HTTP normal (como haría una app web),
 * este microservicio se conecta a NATS y "escucha" mensajes.
 *
 * El flujo es así:
 *   Frontend → API Gateway (HTTP) → NATS → Este microservicio
 */

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { ValidationPipe } from '@nestjs/common';
import { RpcHttpExceptionFilter } from './common/filters/rpc-http-exception.filter';

const natsServers = (process.env.NATS_SERVERS ?? 'nats://localhost:4222')
  .split(',')
  .map((server) => server.trim())
  .filter(Boolean);

async function bootstrap() {
  /**
   * createMicroservice: crea la app como microservicio (no como servidor HTTP)
   * Transport.NATS: le dice a NestJS que use NATS como canal de comunicación
   * url: dirección donde corre NATS (en Docker será el nombre del contenedor)
   */

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    AppModule,
    {
      transport: Transport.NATS,
      options: {
        servers: natsServers,
      },
    },
  );

  /**
   * ValidationPipe: valida automáticamente los datos que llegan
   * usando las reglas que defines en los DTOs (con decoradores como @IsString, etc.)
   * whitelist: true → elimina campos que no estén en el DTO (seguridad extra)
   */
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  app.useGlobalFilters(new RpcHttpExceptionFilter());

  await app.listen();
  console.log('🚀 Microservicio de Producción escuchando en NATS...');
}

bootstrap();
