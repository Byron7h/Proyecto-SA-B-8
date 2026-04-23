import { Controller, Logger } from '@nestjs/common';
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
  private readonly logger = new Logger(AuthController.name);
  private readonly serviceName = 'ms-users';

  constructor(private readonly authService: AuthService) {}

  // Extrae traceId del payload para correlacion de logs entre microservicios.
  private extractTraceId(payload: unknown): string | null {
    if (!payload || typeof payload !== 'object') {
      return null;
    }

    if (!('traceId' in payload)) {
      return null;
    }

    const traceId = (payload as { traceId?: unknown }).traceId;
    return typeof traceId === 'string' && traceId.length > 0 ? traceId : null;
  }

  // Wrapper estandar: recibida -> completada | error + debug.
  private async handleNatsRequest<T>(
    pattern: string,
    payload: unknown,
    handler: () => Promise<T> | T,
  ): Promise<T> {
    const traceId = this.extractTraceId(payload);

    // INFO de entrada, util para medir tiempos y frecuencia por pattern.
    this.logger.log({
      message: `Solicitud recibida: ${pattern}`,
      service: this.serviceName,
      traceId,
    });

    try {
      const result = await handler();

      // INFO de exito, util para comparar contra la marca de entrada.
      this.logger.log({
        message: `Solicitud completada exitosamente: ${pattern}`,
        service: this.serviceName,
        traceId,
      });

      return result;
    } catch (error) {
      // ERROR funcional/tecnico durante ejecucion del pattern.
      this.logger.error({
        message: `Error al procesar solicitud: ${pattern}`,
        service: this.serviceName,
        traceId,
        error: error instanceof Error ? error.message : String(error),
      });

      // DEBUG con stack completo para troubleshooting en local.
      this.logger.debug({
        message: `Stack trace para ${pattern}`,
        service: this.serviceName,
        traceId,
        stack: error instanceof Error ? error.stack : String(error),
      });

      throw error;
    }
  }

  @MessagePattern('users.auth.login')
  login(@Payload() payload: AuthLoginDto) {
    return this.handleNatsRequest('users.auth.login', payload, () =>
      this.authService.login(payload),
    );
  }

  @MessagePattern('users.auth.verify.email')
  verifyEmail(@Payload() payload: AuthVerifyEmailDto) {
    return this.handleNatsRequest('users.auth.verify.email', payload, () =>
      this.authService.verifyEmail(payload),
    );
  }

  @MessagePattern('users.auth.resend.verification')
  resendVerification(@Payload() payload: AuthResendVerificationDto) {
    return this.handleNatsRequest(
      'users.auth.resend.verification',
      payload,
      () => this.authService.resendVerification(payload),
    );
  }

  @MessagePattern('users.auth.resend.password.setup')
  resendPasswordSetup(@Payload() payload: AuthResendPasswordSetupDto) {
    return this.handleNatsRequest(
      'users.auth.resend.password.setup',
      payload,
      () => this.authService.resendPasswordSetup(payload),
    );
  }

  @MessagePattern('users.auth.forgot.password')
  forgotPassword(@Payload() payload: AuthForgotPasswordDto) {
    return this.handleNatsRequest('users.auth.forgot.password', payload, () =>
      this.authService.forgotPassword(payload),
    );
  }

  @MessagePattern('users.auth.reset.password')
  resetPassword(@Payload() payload: AuthResetPasswordDto) {
    return this.handleNatsRequest('users.auth.reset.password', payload, () =>
      this.authService.resetPassword(payload),
    );
  }

  @MessagePattern('users.auth.set.initial.password')
  async setInitialPassword(@Payload() payload: AuthSetInitialPasswordDto) {
    return this.handleNatsRequest(
      'users.auth.set.initial.password',
      payload,
      () => this.authService.setInitialPassword(payload),
    );
  }

  @MessagePattern('users.auth.validate.token')
  validateToken(@Payload() payload: AuthValidateTokenDto) {
    return this.handleNatsRequest('users.auth.validate.token', payload, () =>
      this.authService.validateToken(payload),
    );
  }
}
