import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Payment } from '../domain/entities/payment.entity';
import { envs } from '../config/envs';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: envs.databaseUrl,
      entities: [Payment],
      synchronize: envs.nodeEnv === 'dev',
      logging: envs.nodeEnv === 'dev',
    }),
  ],
})
export class DatabaseModule {}
