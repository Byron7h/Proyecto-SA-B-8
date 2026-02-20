import { NestFactory } from '@nestjs/core';
import { PlanningModule } from './ms-planning.module';

async function bootstrap() {
  const app = await NestFactory.create(PlanningModule);
  await app.listen(process.env.port ?? 3000);
}
bootstrap();
