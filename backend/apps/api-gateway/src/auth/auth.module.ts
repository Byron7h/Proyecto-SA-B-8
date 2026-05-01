import { Global, Module } from '@nestjs/common';
import { NatsModule } from '../transports/nats/nats.module';
import { AuthController } from './auth.controller';
import { AuthGuard } from './guards/auth.guard';
import { RolesGuard } from './guards/roles.guard';

@Global()
@Module({
  imports: [NatsModule],
  controllers: [AuthController],
  providers: [AuthGuard, RolesGuard],
  exports: [AuthGuard, RolesGuard, NatsModule],
})
export class AuthModule {}
