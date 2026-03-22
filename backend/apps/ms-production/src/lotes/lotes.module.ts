/**
 * LOTES MODULE
 * Importa FormulasModule para poder usar FormulasService dentro de LotesService.
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { LotesController } from './lotes.controller';
import { LotesService } from './lotes.service';
import { Lote } from './entities/lote.entity';
import { FormulasModule } from '../formulas/formulas.module';
import { LogsModule } from '../log/logs.module';
import { OrdenProduccion } from '../ordenes/entities/orden.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Lote, OrdenProduccion]),
    FormulasModule,
    LogsModule,
    // Registrar el cliente NATS para poder emitir eventos a otros microservicios
    ClientsModule.register([
      {
        name: 'NATS_SERVICE', // este nombre es el que usamos con @Inject('NATS_SERVICE')
        transport: Transport.NATS,
        options: {
          servers: [process.env.NATS_SERVERS || 'nats://localhost:4222'],
        },
      },
    ]),
  ],
  controllers: [LotesController],
  providers: [LotesService],
  exports: [LotesService],
})
export class LotesModule {}