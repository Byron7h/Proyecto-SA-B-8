// En desarrollo, cargar .env solo si existe; en producción usa Secrets de K8s
if (process.env.NODE_ENV !== 'production') {
  try {
    import('dotenv/config');
  } catch (e) {
    // Ignorar error si dotenv no está disponible
  }
}

import { NestFactory } from '@nestjs/core';
import { MsInventarioModule } from './ms-inventory.module';
import { Transport } from '@nestjs/microservices';
import { WinstonModule } from 'nest-winston';
import { Logger, ValidationPipe } from '@nestjs/common';
import { json, raw } from 'express';
import { winstonConfig } from './config/logger.config';
import { GlobalExceptionFilter } from './filters/global-exception.filter';

const natsServers = (process.env.NATS_SERVERS ?? 'nats://localhost:4222')
  .split(',')
  .map((server) => server.trim());

async function bootstrap() {
  // App HTTP principal: aqui se conecta Winston como logger global.
  const app = await NestFactory.create(MsInventarioModule, {
    bodyParser: false,
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
    logger: WinstonModule.createLogger(winstonConfig),
  });

  app.use('/payments/webhook', raw({ type: 'application/json' }));
  app.use(json());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      // For NATS microservice messages some wrappers or metadata may be present.
      // Disallowing non-whitelisted properties causes valid messages to be rejected
      // when transport wrappers are used, so keep forbidNonWhitelisted disabled.
      forbidNonWhitelisted: false,
    }),
  );
  app.useGlobalFilters(new GlobalExceptionFilter());

  // Se mantiene NATS como transporte del microservicio; solo se agrega HTTP en paralelo.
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

  await app.startAllMicroservices();
  // Puerto 9090 se usa para exponer /metrics y mantener observabilidad en Kubernetes.
  await app.listen(9090);

  new Logger('Bootstrap').log({
    message: 'ms-inventory iniciado en modo hibrido (NATS + HTTP 9090)',
    service: 'ms-inventory',
    traceId: null,
  });
}
bootstrap();
