import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { LogsModule } from '../log/logs.module';
import { UserEntity } from '../users/entities/user.entity';
import { VerificationTokenEntity } from './entities/verification-token.entity';
import { MailService } from './mail.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([UserEntity, VerificationTokenEntity]),
    JwtModule.register({
      secret: process.env.JWT_SECRET ?? 'pharm-users-dev-secret',
      signOptions: {
        expiresIn: 60 * 60 * 24,
      },
    }),
    LogsModule,
  ],
  controllers: [AuthController],
  providers: [AuthService, MailService],
})
export class AuthModule {}
