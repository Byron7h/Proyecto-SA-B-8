import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AuthVerifyEmailDto } from './dto/verify-email.dto';
import { AuthSetInitialPasswordDto } from './dto/set-initial-password.dto';
import { AuthLoginDto } from './dto/login.dto';
import { AuthResendVerificationDto } from './dto/resend-verification.dto';
import { AuthResendPasswordSetupDto } from './dto/resend-password-setup.dto';
import { AuthForgotPasswordDto } from './dto/forgot-password.dto';
import { AuthResetPasswordDto } from './dto/reset-password.dto';
import { AuthValidateTokenDto } from './dto/validate-token.dto';
import { AuthService } from './auth.service';

@Controller('auth')
/**
 * Controlador de autenticación del microservicio de usuarios.
 * Expone los patrones de login, verificación de correo y gestión de contraseñas/tokens.
 */
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @MessagePattern('users.auth.login')
  login(@Payload() payload: AuthLoginDto) {
    return this.authService.login(payload);
  }

  @MessagePattern('users.auth.verify.email')
  verifyEmail(@Payload() payload: AuthVerifyEmailDto) {
    return this.authService.verifyEmail(payload);
  }

  @MessagePattern('users.auth.resend.verification')
  resendVerification(@Payload() payload: AuthResendVerificationDto) {
    return this.authService.resendVerification(payload);
  }

  @MessagePattern('users.auth.resend.password.setup')
  resendPasswordSetup(@Payload() payload: AuthResendPasswordSetupDto) {
    return this.authService.resendPasswordSetup(payload);
  }

  @MessagePattern('users.auth.forgot.password')
  forgotPassword(@Payload() payload: AuthForgotPasswordDto) {
    return this.authService.forgotPassword(payload);
  }

  @MessagePattern('users.auth.reset.password')
  resetPassword(@Payload() payload: AuthResetPasswordDto) {
    return this.authService.resetPassword(payload);
  }

  @MessagePattern('users.auth.set.initial.password')
  async setInitialPassword(@Payload() payload: AuthSetInitialPasswordDto) {
    const authService = this.authService as {
      setInitialPassword: (
        data: AuthSetInitialPasswordDto,
      ) => Promise<Record<string, unknown>>;
    };

    return authService.setInitialPassword(payload);
  }

  @MessagePattern('users.auth.validate.token')
  validateToken(@Payload() payload: AuthValidateTokenDto) {
    return this.authService.validateToken(payload);
  }
}
