import { NestFactory } from '@nestjs/core';
import { MsProductionModule } from './ms-production.module';

async function bootstrap() {
  const app = await NestFactory.create(MsProductionModule);
  await app.listen(process.env.port ?? 3000);
}
bootstrap();
