import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AuthVerifyEmailDto } from './dto/verify-email.dto';
import { AuthSetInitialPasswordDto } from './dto/set-initial-password.dto';
import { AuthLoginDto } from './dto/login.dto';
import { AuthResendVerificationDto } from './dto/resend-verification.dto';
import { AuthResendPasswordSetupDto } from './dto/resend-password-setup.dto';
import { AuthForgotPasswordDto } from './dto/forgot-password.dto';
import { AuthService, type ResetPasswordPayload } from './auth.service';

type ValidateTokenPayload = {
  token: string;
};

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @MessagePattern('users.auth.login')
  login(@Payload() payload: AuthLoginDto): Promise<Record<string, unknown>> {
    return this.authService.login(payload);
  }

  @MessagePattern('users.auth.verify.email')
  verifyEmail(
    @Payload() payload: AuthVerifyEmailDto,
  ): Promise<Record<string, unknown>> {
    return this.authService.verifyEmail(payload);
  }

  @MessagePattern('users.auth.resend.verification')
  resendVerification(
    @Payload() payload: AuthResendVerificationDto,
  ): Promise<Record<string, unknown>> {
    return this.authService.resendVerification(payload);
  }

  @MessagePattern('users.auth.resend.password.setup')
  resendPasswordSetup(
    @Payload() payload: AuthResendPasswordSetupDto,
  ): Promise<Record<string, unknown>> {
    return this.authService.resendPasswordSetup(payload);
  }

  @MessagePattern('users.auth.forgot.password')
  forgotPassword(
    @Payload() payload: AuthForgotPasswordDto,
  ): Promise<Record<string, unknown>> {
    return this.authService.forgotPassword(payload);
  }

  @MessagePattern('users.auth.reset.password')
  resetPassword(
    @Payload() payload: ResetPasswordPayload,
  ): Promise<Record<string, unknown>> {
    return this.authService.resetPassword(payload);
  }

  @MessagePattern('users.auth.set.initial.password')
  async setInitialPassword(
    @Payload() payload: AuthSetInitialPasswordDto,
  ): Promise<Record<string, unknown>> {
    const authService = this.authService as {
      setInitialPassword: (
        data: AuthSetInitialPasswordDto,
      ) => Promise<Record<string, unknown>>;
    };

    return authService.setInitialPassword(payload);
  }

  @MessagePattern('users.auth.validate.token')
  validateToken(
    @Payload() payload: ValidateTokenPayload,
  ): Promise<Record<string, unknown>> {
    return this.authService.validateToken(payload.token);
  }
}
