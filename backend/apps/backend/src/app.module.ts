import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { PlanningController } from './app.controller';

@Module({
  imports: [
    ClientsModule.register([
      {
        name: 'PLANNING_SERVICE',
        transport: Transport.NATS,
        options: {
          servers: ['nats://localhost:4222'],
        },
      },
      // Otros microservicios
    ]),
  ],
  controllers: [PlanningController],
})
export class AppModule {}