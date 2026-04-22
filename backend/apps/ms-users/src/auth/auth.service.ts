import { randomBytes } from 'crypto';
import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { LogsService } from '../log/logs.service';
import { UserStatus } from '../users/constants/user.constants';
import { UserEntity } from '../users/entities/user.entity';
import { AuthVerifyEmailDto } from './dto/verify-email.dto';
import { AuthSetInitialPasswordDto } from './dto/set-initial-password.dto';
import { AuthLoginDto } from './dto/login.dto';
import { AuthResendVerificationDto } from './dto/resend-verification.dto';
import { AuthResendPasswordSetupDto } from './dto/resend-password-setup.dto';
import { AuthForgotPasswordDto } from './dto/forgot-password.dto';
import { AuthResetPasswordDto } from './dto/reset-password.dto';
import { AuthValidateTokenDto } from './dto/validate-token.dto';
import { VerificationTokenEntity } from './entities/verification-token.entity';
import { NotificationsClient } from '../notifications/notifications.client';
import { ResourceNotFoundException } from '../exceptions/resource-not-found.exception';
import { ValidationFailedException } from '../exceptions/validation-failed.exception';

type VerificationTokenType =
  | 'EMAIL_VERIFICATION'
  | 'PASSWORD_SETUP'
  | 'PASSWORD_RESET';

@Injectable()
export class AuthService {
  // Logs de exito en capa de negocio; errores se centralizan en GlobalExceptionFilter.
  private readonly logger = new Logger(AuthService.name);

  private readonly emailVerificationTokenTtlMs = this.getPositiveIntFromEnv(
    'AUTH_EMAIL_VERIFICATION_TOKEN_TTL_MS',
    10 * 60 * 1000,
  );

  private readonly passwordSetupTokenTtlMs = this.getPositiveIntFromEnv(
    'AUTH_PASSWORD_SETUP_TOKEN_TTL_MS',
    30 * 60 * 1000,
  );

  private readonly passwordResetTokenTtlMs = this.getPositiveIntFromEnv(
    'AUTH_PASSWORD_RESET_TOKEN_TTL_MS',
    2 * 60 * 1000,
  );

  private readonly passwordResetJwtExpiresInSeconds = Math.max(
    1,
    Math.floor(this.passwordResetTokenTtlMs / 1000),
  );

  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    @InjectRepository(VerificationTokenEntity)
    private readonly verificationTokenRepository: Repository<VerificationTokenEntity>,
    private readonly jwtService: JwtService,
    private readonly logsService: LogsService,
    private readonly notificationsClient: NotificationsClient,
  ) {}

  /** Autentica usuario activo y emite JWT de acceso. */
  async login(payload: AuthLoginDto): Promise<Record<string, unknown>> {
    const user = await this.userRepository.findOne({
      where: { username: payload.username },
      relations: { userRoles: { role: true } },
    });

    if (!user) {
      await this.logsService.createLog({
        action: 'LOGIN_FAILED',
        entity: 'AUTH',
        details: { username: payload.username, reason: 'USER_NOT_FOUND' },
        ...this.getLogMeta(payload),
      });

      // Excepcion tipada para que el filtro global la trate como warn (4xx).
      this.rpcError(401, 'Usuario no encontrado');
    }

    const isPasswordValid = await bcrypt.compare(
      payload.password,
      user.passwordHash,
    );

    if (!isPasswordValid) {
      await this.logsService.createLog({
        userId: user.id,
        action: 'LOGIN_FAILED',
        entity: 'AUTH',
        entityId: String(user.id),
        details: { reason: 'INVALID_PASSWORD' },
        ...this.getLogMeta(payload),
      });

      this.rpcError(401, 'Password incorrecta');
    }

    if (user.status !== UserStatus.ACTIVE) {
      await this.logsService.createLog({
        userId: user.id,
        action: 'LOGIN_FAILED',
        entity: 'AUTH',
        entityId: String(user.id),
        details: { reason: `USER_STATUS_${user.status}` },
        ...this.getLogMeta(payload),
      });

      this.rpcError(403, 'Usuario inactivo o pendiente de activación');
    }

    const primaryRole = this.getPrimaryRoleOrFail(user);

    const tokenPayload = {
      sub: user.id,
      username: user.username,
      email: user.email,
      rol: primaryRole,
    };

    const accessToken = await this.jwtService.signAsync(tokenPayload);

    await this.logsService.createLog({
      userId: user.id,
      action: 'LOGIN_SUCCESS',
      entity: 'AUTH',
      entityId: String(user.id),
      ...this.getLogMeta(payload),
    });

    // INFO para auditoria de accesos y analitica de autenticacion.
    this.logger.log({
      message: `Login exitoso para usuario ${user.username}`,
      service: 'ms-users',
      traceId: null,
    });

    return this.success(200, 'Inicio de sesión exitoso', {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: 86400,
      user: this.buildAuthUser(user, primaryRole),
    });
  }

  /** Verifica correo usando token y genera token para definir contraseña inicial. */
  async verifyEmail(
    payload: AuthVerifyEmailDto,
  ): Promise<Record<string, unknown>> {
    const verification = await this.findActiveTokenOrFail(
      payload.token,
      'EMAIL_VERIFICATION',
      'Token de verificación inválido',
      'El token de verificación expiró',
    );

    verification.user.emailVerified = true;
    verification.used = true;

    const { token: setupPasswordToken, expiresAt: setupExpiresAt } =
      await this.createAndStoreVerificationToken(
        verification.user,
        'PASSWORD_SETUP',
        this.passwordSetupTokenTtlMs,
      );

    await this.userRepository.save(verification.user);
    await this.verificationTokenRepository.save(verification);

    await this.logsService.createLog({
      userId: verification.user.id,
      action: 'USER_EMAIL_VERIFIED',
      entity: 'USER',
      entityId: String(verification.user.id),
      ...this.getLogMeta(payload),
    });

    this.logger.log({
      message: `Correo verificado para usuario ${verification.user.username}`,
      service: 'ms-users',
      traceId: null,
    });

    return this.success(
      200,
      'Correo verificado. Ahora debe definir su contraseña',
      {
        user: {
          id: verification.user.id,
          emailVerified: verification.user.emailVerified,
          status: verification.user.status,
        },
        passwordSetupToken: setupPasswordToken,
        passwordSetupExpiresAt: setupExpiresAt,
      },
    );
  }

  /** Reenvía token de verificación de correo cuando corresponde. */
  async resendVerification(
    payload: AuthResendVerificationDto,
  ): Promise<Record<string, unknown>> {
    const genericMessage =
      'Si el correo existe, se envió un nuevo token de verificación';

    const user = await this.findUserByEmail(payload.email);

    if (!user || user.emailVerified) {
      return this.success(200, genericMessage);
    }

    await this.markUnusedTokensAsUsed(user.id, 'EMAIL_VERIFICATION');

    const { token: verificationToken } =
      await this.createAndStoreVerificationToken(
        user,
        'EMAIL_VERIFICATION',
        this.emailVerificationTokenTtlMs,
      );

    await this.notificationsClient.sendConfirmationEmail(
      user.email,
      user.username,
      verificationToken,
    );

    await this.logsService.createLog({
      userId: user.id,
      action: 'USER_EMAIL_VERIFICATION_RESENT',
      entity: 'USER',
      entityId: String(user.id),
      ...this.getLogMeta(payload),
    });

    this.logger.log({
      message: `Recuperacion de password solicitada por ${user.username}`,
      service: 'ms-users',
      traceId: null,
    });

    return this.success(200, genericMessage);
  }

  /** Reenvía token para configuración de contraseña inicial. */
  async resendPasswordSetup(
    payload: AuthResendPasswordSetupDto,
  ): Promise<Record<string, unknown>> {
    const genericMessage =
      'Si el correo existe, se envió un nuevo token para definir contraseña';

    const user = await this.findUserByEmail(payload.email);

    if (!user || !user.emailVerified || user.status === UserStatus.ACTIVE) {
      return this.success(200, genericMessage);
    }

    await this.markUnusedTokensAsUsed(user.id, 'PASSWORD_SETUP');

    const { token: setupPasswordToken } =
      await this.createAndStoreVerificationToken(
        user,
        'PASSWORD_SETUP',
        this.passwordSetupTokenTtlMs,
      );

    await this.notificationsClient.sendPasswordSetupEmail(
      user.email,
      user.username,
      setupPasswordToken,
    );

    await this.logsService.createLog({
      userId: user.id,
      action: 'USER_PASSWORD_SETUP_RESENT',
      entity: 'USER',
      entityId: String(user.id),
      ...this.getLogMeta(payload),
    });

    this.logger.log({
      message: `Reenvio de configuracion de password inicial para usuario ${user.username}`,
      service: 'ms-users',
      traceId: null,
    });

    return this.success(200, genericMessage);
  }

  /** Inicia flujo de recuperación de contraseña por correo. */
  async forgotPassword(
    payload: AuthForgotPasswordDto,
  ): Promise<Record<string, unknown>> {
    const user = await this.findUserByEmail(payload.email);

    if (!user) {
      this.rpcError(404, 'El correo no está registrado');
    }

    if (user.status !== UserStatus.ACTIVE) {
      this.rpcError(403, 'Solo usuarios activos pueden recuperar contraseña');
    }

    await this.markUnusedTokensAsUsed(user.id, 'PASSWORD_RESET');

    const resetToken = await this.jwtService.signAsync(
      {
        sub: user.id,
        purpose: 'PASSWORD_RESET',
        nonce: randomBytes(8).toString('hex'),
      },
      { expiresIn: this.passwordResetJwtExpiresInSeconds },
    );

    await this.createAndStoreVerificationToken(
      user,
      'PASSWORD_RESET',
      this.passwordResetTokenTtlMs,
      resetToken,
    );

    await this.notificationsClient.sendPasswordRecoveryEmail(
      user.email,
      user.username,
      resetToken,
    );

    await this.logsService.createLog({
      userId: user.id,
      action: 'USER_PASSWORD_RESET_REQUESTED',
      entity: 'AUTH',
      entityId: String(user.id),
      ...this.getLogMeta(payload),
    });

    this.logger.log({
      message: `Recuperacion de password solicitada por ${user.username}`,
      service: 'ms-users',
      traceId: null,
    });

    return this.success(
      200,
      'Se envió un enlace de recuperación al correo registrado',
    );
  }

  /** Restablece contraseña validando token, expiración y confirmación. */
  async resetPassword(
    payload: AuthResetPasswordDto,
  ): Promise<Record<string, unknown>> {
    if (payload.newPassword !== payload.confirmPassword) {
      this.rpcError(400, 'La confirmación de contraseña no coincide');
    }

    const resetToken = await this.verificationTokenRepository.findOne({
      where: {
        token: payload.token,
        type: 'PASSWORD_RESET',
        used: false,
      },
      relations: { user: true },
    });

    if (!resetToken) {
      this.rpcError(404, 'Token de recuperación inválido');
    }

    if (resetToken.expiresAt.getTime() < Date.now()) {
      this.rpcError(400, 'El token de recuperación expiró');
    }

    try {
      const decoded = this.jwtService.verify<{
        sub: number;
        purpose?: string;
      }>(payload.token);

      if (
        decoded.purpose !== 'PASSWORD_RESET' ||
        decoded.sub !== resetToken.user.id
      ) {
        this.rpcError(401, 'Token de recuperación inválido o expirado');
      }
    } catch {
      this.rpcError(401, 'Token de recuperación inválido o expirado');
    }

    resetToken.user.passwordHash = await bcrypt.hash(payload.newPassword, 10);
    resetToken.used = true;

    await this.userRepository.save(resetToken.user);
    await this.verificationTokenRepository.save(resetToken);

    await this.notificationsClient.sendPasswordChangedConfirmationEmail(
      resetToken.user.email,
      resetToken.user.username,
    );

    await this.logsService.createLog({
      userId: resetToken.user.id,
      action: 'USER_PASSWORD_RESET_SUCCESS',
      entity: 'AUTH',
      entityId: String(resetToken.user.id),
      ...this.getLogMeta(payload),
    });

    return this.success(200, 'Contraseña restablecida exitosamente');
  }

  /** Define contraseña inicial y activa cuenta pendiente. */
  async setInitialPassword(
    payload: AuthSetInitialPasswordDto,
  ): Promise<Record<string, unknown>> {
    const setupToken = await this.verificationTokenRepository.findOne({
      where: {
        token: payload.token,
        type: 'PASSWORD_SETUP',
        used: false,
      },
      relations: { user: true },
    });

    if (!setupToken) {
      this.rpcError(404, 'Token para definir contraseña inválido');
    }

    if (setupToken.expiresAt.getTime() < Date.now()) {
      this.rpcError(400, 'El token para definir contraseña expiró');
    }

    if (!setupToken.user.emailVerified) {
      this.rpcError(
        403,
        'Debe verificar su correo antes de definir contraseña',
      );
    }

    setupToken.user.passwordHash = await bcrypt.hash(payload.newPassword, 10);
    setupToken.user.status = UserStatus.ACTIVE;
    setupToken.used = true;

    await this.userRepository.save(setupToken.user);
    await this.verificationTokenRepository.save(setupToken);

    await this.logsService.createLog({
      userId: setupToken.user.id,
      action: 'USER_INITIAL_PASSWORD_SET',
      entity: 'USER',
      entityId: String(setupToken.user.id),
      ...this.getLogMeta(payload),
    });

    return this.success(
      200,
      'Contraseña definida exitosamente. Cuenta activada',
      {
        user: {
          id: setupToken.user.id,
          emailVerified: setupToken.user.emailVerified,
          status: setupToken.user.status,
        },
      },
    );
  }

  /** Valida JWT y devuelve token renovado junto a los datos mínimos del usuario. */
  async validateToken(
    payload: AuthValidateTokenDto,
  ): Promise<Record<string, unknown>> {
    try {
      const tokenPayload = this.jwtService.verify<Record<string, unknown>>(
        payload.token,
      );

      const userId = Number(tokenPayload.sub);
      const user = await this.userRepository.findOne({
        where: { id: userId },
        relations: { userRoles: { role: true } },
      });

      if (!user) {
        this.rpcError(401, 'Token inválido o usuario no encontrado');
      }

      if (user.status !== UserStatus.ACTIVE) {
        this.rpcError(403, 'Usuario inactivo o pendiente de activación');
      }

      const primaryRole = this.getPrimaryRoleOrFail(user);

      const refreshedToken = await this.jwtService.signAsync({
        sub: user.id,
        username: user.username,
        email: user.email,
        rol: primaryRole,
      });

      return this.success(200, 'Token válido', {
        valid: true,
        user: this.buildAuthUser(user, primaryRole),
        token: refreshedToken,
      });
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      this.rpcError(401, 'Token inválido o expirado');
    }
  }

  /** Construye la estructura de usuario para respuestas de autenticación. */
  private buildAuthUser(
    user: Pick<UserEntity, 'id' | 'username' | 'email'>,
    rol: string,
  ): {
    id: number;
    username: string;
    email: string;
    rol: string;
  } {
    return {
      id: user.id,
      username: user.username,
      email: user.email,
      rol,
    };
  }

  /** Busca usuario por correo electrónico. */
  private async findUserByEmail(email: string): Promise<UserEntity | null> {
    return this.userRepository.findOne({
      where: { email },
    });
  }

  /** Obtiene el rol principal del usuario o lanza error si no tiene asignación. */
  private getPrimaryRoleOrFail(user: UserEntity): string {
    const primaryRole = user.userRoles[0]?.role?.name;

    if (!primaryRole) {
      this.rpcError(403, 'Usuario sin rol asignado');
    }

    return primaryRole;
  }

  /** Marca como usados todos los tokens activos de un tipo para un usuario. */
  private async markUnusedTokensAsUsed(
    userId: number,
    type: VerificationTokenType,
  ): Promise<void> {
    await this.verificationTokenRepository.update(
      {
        user: { id: userId },
        type,
        used: false,
      },
      { used: true },
    );
  }

  /** Crea y persiste un token de verificación/recuperación con fecha de expiración. */
  private async createAndStoreVerificationToken(
    user: UserEntity,
    type: VerificationTokenType,
    expiresInMs: number,
    token = randomBytes(32).toString('hex'),
  ): Promise<{ token: string; expiresAt: Date }> {
    const expiresAt = new Date(Date.now() + expiresInMs);

    await this.verificationTokenRepository.save(
      this.verificationTokenRepository.create({
        user,
        token,
        type,
        expiresAt,
      }),
    );

    return { token, expiresAt };
  }

  /** Obtiene token activo válido o lanza error de inválido/expirado según corresponda. */
  private async findActiveTokenOrFail(
    token: string,
    type: VerificationTokenType,
    invalidMessage: string,
    expiredMessage: string,
  ): Promise<VerificationTokenEntity> {
    const verificationToken = await this.verificationTokenRepository.findOne({
      where: {
        token,
        type,
        used: false,
      },
      relations: { user: true },
    });

    if (!verificationToken) {
      this.rpcError(404, invalidMessage);
    }

    if (verificationToken.expiresAt.getTime() < Date.now()) {
      this.rpcError(400, expiredMessage);
    }

    return verificationToken;
  }

  /** Extrae metadatos de request para trazabilidad de auditoría. */
  private getLogMeta(payload: {
    requestMeta?: { ipAddress?: string; userAgent?: string };
  }): {
    ipAddress?: string;
    userAgent?: string;
  } {
    return {
      ipAddress: payload.requestMeta?.ipAddress,
      userAgent: payload.requestMeta?.userAgent,
    };
  }

  /** Estructura una respuesta exitosa estándar del servicio. */
  private success(
    statusCode: number,
    message: string,
    data?: Record<string, unknown>,
  ): Record<string, unknown> {
    return {
      statusCode,
      message,
      ...(data ? { data } : {}),
    };
  }

  /** Lanza excepciones de dominio para que el filtro global normalice la respuesta RPC. */
  private rpcError(statusCode: number, message: string): never {
    if (statusCode === 404) {
      throw new ResourceNotFoundException(message, { statusCode });
    }

    if (statusCode >= 400 && statusCode < 500) {
      throw new ValidationFailedException(message, { statusCode });
    }

    throw new InternalServerErrorException({
      message,
      statusCode,
    });
  }

  private getPositiveIntFromEnv(key: string, fallback: number): number {
    const value = Number(process.env[key]);

    if (!Number.isFinite(value) || value <= 0) {
      return fallback;
    }

    return Math.floor(value);
  }
}
