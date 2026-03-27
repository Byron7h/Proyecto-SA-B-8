import { Module } from '@nestjs/common';
import { MsUsersController } from './ms-users.controller';
import { MsUsersService } from './ms-users.service';
import { AuthModule } from './auth/auth.module';
import { DatabaseModule } from './database/database.module';
import { LogsModule } from './log/logs.module';
import { TicketsModule } from './tickets/tickets.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [DatabaseModule, AuthModule, LogsModule, UsersModule, TicketsModule],
  controllers: [MsUsersController],
  providers: [MsUsersService],
})
export class MsUsersModule {}
