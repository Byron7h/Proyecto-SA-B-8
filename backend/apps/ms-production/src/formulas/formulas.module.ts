/**
 * FORMULAS MODULE
 *
 * El módulo "registra" todo lo que pertenece a Fórmulas:
 * - imports: TypeOrmModule.forFeature([Formula]) registra la entidad para poder inyectarla
 * - controllers: quién escucha los mensajes NATS
 * - providers: los servicios (lógica de negocio)
 * - exports: lo que otros módulos pueden usar (FormulasService lo necesita LotesModule)
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FormulasController } from './formulas.controller';
import { FormulasService } from './formulas.service';
import { Formula } from './entities/formula.entity';
import { LogsModule } from '../logs/logs.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Formula]),
    LogsModule, // para poder usar LogsService dentro de FormulasService
  ],
  controllers: [FormulasController],
  providers: [FormulasService],
  exports: [FormulasService],
})
export class FormulasModule {}