import 'dotenv/config';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VerificationTokenEntity } from '../auth/entities/verification-token.entity';
import { ActivityLogEntity } from '../log/entities/activity-log.entity';
import { RoleEntity } from '../users/entities/role.entity';
import { UserRoleEntity } from '../users/entities/user-role.entity';
import { UserEntity } from '../users/entities/user.entity';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DATABASE_HOST ?? 'localhost',
      port: Number(process.env.DATABASE_PORT ?? 5432),
      username: process.env.DATABASE_USER ?? 'postgres',
      password: process.env.DATABASE_PASSWORD ?? 'postgres',
      database: process.env.DATABASE_NAME ?? 'pharm_users_db',
      synchronize: process.env.DATABASE_SYNCHRONIZE === 'true',
      entities: [
        UserEntity,
        RoleEntity,
        UserRoleEntity,
        ActivityLogEntity,
        VerificationTokenEntity,
      ],
      logging: false,
    }),
  ],
})
export class DatabaseModule {}
