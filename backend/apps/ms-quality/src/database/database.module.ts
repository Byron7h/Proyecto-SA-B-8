import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: () => ({
        type: 'postgres',
        url: process.env.DATABASE_URL_QUALITY,
        autoLoadEntities: true,
        synchronize: process.env.DATABASE_SYNCHRONIZE_QUALITY === 'true',
        logging: false,
      }),
    }),
  ],
})
export class DatabaseModule {}
