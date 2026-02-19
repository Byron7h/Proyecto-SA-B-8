/**
 * APP MODULE
 *
 * Es el módulo raíz que importa todos los demás módulos.
 * TypeOrmModule.forRoot() configura la conexión a PostgreSQL.
 * Cada microservicio tiene su PROPIA base de datos (restricción del proyecto).
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';

import { FormulasModule } from './formulas/formulas.module';
import { LotesModule } from './lotes/lotes.module';
import { OrdenesModule } from './ordenes/ordenes.module';

import { Formula } from './formulas/entities/formula.entity';
import { Lote } from './lotes/entities/lote.entity';
import { OrdenProduccion } from './ordenes/entities/orden.entity';

@Module({
  imports: [
    // ConfigModule carga las variables de entorno del archivo .env
    //ConfigModule.forRoot({ isGlobal: true }),

    // ScheduleModule habilita los @Cron jobs en toda la app
    //ScheduleModule.forRoot(),

    // Cómo debe quedar (BIEN):
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    ScheduleModule.forRoot(),

    // ── Configuración de la base de datos (Neon PostgreSQL) ──────────────────
    TypeOrmModule.forRoot({
      type: 'postgres',

      /**
       * url: TypeORM acepta una connection string completa.
       * Neon nos da una URL con este formato:
       * postgresql://user:pass@host/dbname?sslmode=require
       *
       * Al usar `url`, no necesitamos host, port, username, etc. por separado.
       */
      url: process.env.DATABASE_URL,

      /**
       * ssl: OBLIGATORIO para Neon.
       * rejectUnauthorized: false → acepta el certificado de Neon sin validarlo
       * localmente. Esto es seguro para este caso porque Neon maneja su propio
       * certificado válido en producción.
       */
      ssl: {
        rejectUnauthorized: false,
      },

      entities: [Formula, Lote, OrdenProduccion],

      /**
       * synchronize: true → TypeORM crea/actualiza las tablas automáticamente.
       * ⚠️ Solo en desarrollo. En producción usar migraciones.
       */
      synchronize: process.env.NODE_ENV !== 'production',
    }),

    // Módulos del dominio
    FormulasModule,
    LotesModule,
    OrdenesModule,
  ],
})
export class AppModule {}