// En desarrollo, cargar .env localmente; en produccion se usan variables del entorno.
if (process.env.NODE_ENV !== 'production') {
  try {
    import('dotenv/config');
  } catch (e) {
    // Ignorar si dotenv no esta disponible en runtime.
  }
}

import { NestFactory } from '@nestjs/core';
import { MsUsersModule } from './ms-users.module';
import { Transport } from '@nestjs/microservices';
import { Logger, ValidationPipe } from '@nestjs/common';
import { WinstonModule } from 'nest-winston';
import { winstonConfig } from './config/logger.config';
import { GlobalExceptionFilter } from './filters/global-exception.filter';

async function bootstrap() {
  const natsServers = (process.env.NATS_SERVERS ?? 'nats://localhost:4222')
    .split(',')
    .map((server) => server.trim());

  // App HTTP principal con logger Winston para salida JSON en stdout.
  // Esto reemplaza el logger por defecto de Nest para estandarizar estructura.
  const app = await NestFactory.create(MsUsersModule, {
    logger: WinstonModule.createLogger(winstonConfig),
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );
  // Filtro global: centraliza formato de errores y niveles warn/error/debug.
  app.useGlobalFilters(new GlobalExceptionFilter());

  // Se conserva la comunicacion NATS y se habilita HTTP en paralelo para /metrics.
  // El puerto 9090 expone /metrics para Prometheus sin afectar los patterns NATS.
  app.connectMicroservice(
    {
      transport: Transport.NATS,
      options: {
        servers: natsServers,
      },
    },
    {
      inheritAppConfig: true,
    },
  );

  // Arranque hibrido: primero NATS, luego endpoint HTTP de metricas.
  await app.startAllMicroservices();
  await app.listen(9090);

  new Logger('Bootstrap').log({
    message: 'ms-users iniciado en modo hibrido (NATS + HTTP 9090)',
    service: 'ms-users',
    traceId: null,
  });
}
void bootstrap();
