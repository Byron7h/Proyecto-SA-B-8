// En desarrollo, cargar .env localmente; en produccion se usan variables del entorno.
if (process.env.NODE_ENV !== 'production') {
  try {
    import('dotenv/config');
  } catch (e) {
    // Ignorar si dotenv no esta disponible en runtime.
  }
}

import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { Transport } from '@nestjs/microservices';
import { AppModule } from './app.module';
import { WinstonModule } from 'nest-winston';
import { winstonConfig } from './config/logger.config';
import { GlobalExceptionFilter } from './filters/global-exception.filter';

async function bootstrap() {
  const natsServers = (process.env.NATS_SERVERS ?? 'nats://localhost:4222')
    .split(',')
    .map((server) => server.trim());

  // App HTTP principal con logger Winston para salida JSON en stdout.
  // Winston reemplaza el logger default de Nest para unificar formato.
  const app = await NestFactory.create(AppModule, {
    logger: WinstonModule.createLogger(winstonConfig),
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );
  // Filtro global: define criterio de severidad y respuesta uniforme.
  app.useGlobalFilters(new GlobalExceptionFilter());

  // Se conserva la comunicacion NATS y se habilita HTTP en paralelo para /metrics.
  // Esto mantiene contratos NATS y expone metricas en el mismo proceso.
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

  // Arranque hibrido: NATS + HTTP 9090.
  await app.startAllMicroservices();
  await app.listen(9090);

  new Logger('Bootstrap').log({
    message: 'ms-quality iniciado en modo hibrido (NATS + HTTP 9090)',
    service: 'ms-quality',
    traceId: null,
  });
}
void bootstrap();
