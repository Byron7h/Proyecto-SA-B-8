import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LogsModule } from '../log/logs.module';
import { UsersController } from './users.controller';
import { RoleEntity } from './entities/role.entity';
import { UserEntity } from './entities/user.entity';
import { UsersService } from './users.service';

@Module({
  imports: [TypeOrmModule.forFeature([UserEntity, RoleEntity]), LogsModule],
  controllers: [UsersController],
  providers: [UsersService],
})
export class UsersModule {}
