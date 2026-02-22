/**
 * LOTES MODULE
 * Importa FormulasModule para poder usar FormulasService dentro de LotesService.
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LotesController } from './lotes.controller';
import { LotesService } from './lotes.service';
import { Lote } from './entities/lote.entity';
import { FormulasModule } from '../formulas/formulas.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Lote]),
    FormulasModule, // Necesario para inyectar FormulasService
  ],
  controllers: [LotesController],
  providers: [LotesService],
  exports: [LotesService],
})
export class LotesModule {}
