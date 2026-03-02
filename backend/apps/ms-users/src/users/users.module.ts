import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MailService } from '../auth/mail.service';
import { VerificationTokenEntity } from '../auth/entities/verification-token.entity';
import { LogsModule } from '../log/logs.module';
import { UsersController } from './users.controller';
import { RoleEntity } from './entities/role.entity';
import { UserRoleEntity } from './entities/user-role.entity';
import { UserEntity } from './entities/user.entity';
import { UsersService } from './users.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      UserEntity,
      RoleEntity,
      UserRoleEntity,
      VerificationTokenEntity,
    ]),
    LogsModule,
  ],
  controllers: [UsersController],
  providers: [UsersService, MailService],
})
export class UsersModule {}
