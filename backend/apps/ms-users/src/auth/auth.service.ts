import { randomBytes } from 'crypto';
import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { RpcException } from '@nestjs/microservices';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { QueryFailedError, Repository } from 'typeorm';
import { LogsService } from '../log/logs.service';
import { UserStatus, UserType } from '../users/constants/user.constants';
import { RoleEntity } from '../users/entities/role.entity';
import { UserRoleEntity } from '../users/entities/user-role.entity';
import { UserEntity } from '../users/entities/user.entity';
import { VerifyEmailDto } from './dto/verify-email.dto';
import { SetInitialPasswordDto } from './dto/set-initial-password.dto';
import { LoginDto } from './dto/login.dto';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { CreateClientDto } from './dto/create-client.dto';
import { ResendVerificationDto } from './dto/resend-verification.dto';
import { ResendPasswordSetupDto } from './dto/resend-password-setup.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { VerificationTokenEntity } from './entities/verification-token.entity';
import { MailService } from './mail.service';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    @InjectRepository(RoleEntity)
    private readonly roleRepository: Repository<RoleEntity>,
    @InjectRepository(UserRoleEntity)
    private readonly userRoleRepository: Repository<UserRoleEntity>,
    @InjectRepository(VerificationTokenEntity)
    private readonly verificationTokenRepository: Repository<VerificationTokenEntity>,
    private readonly jwtService: JwtService,
    private readonly logsService: LogsService,
    private readonly mailService: MailService,
  ) {}

  async createEmployee(
    payload: CreateEmployeeDto,
  ): Promise<Record<string, unknown>> {
    const emailExists = await this.userRepository.exists({
      where: { email: payload.email },
    });

    if (emailExists) {
      this.rpcError(409, 'El correo ya está registrado');
    }

    const role = await this.roleRepository.findOne({
      where: { id: payload.roleId },
    });

    if (!role) {
      this.rpcError(400, 'El rol indicado no existe');
    }

    const username = await this.generateUniqueUsername(
      payload.firstName,
      payload.lastName,
    );
    const password = this.generateTemporaryPassword();
    const passwordHash = await bcrypt.hash(password, 10);

    const user = await this.userRepository.save(
      this.userRepository.create({
        username,
        email: payload.email,
        passwordHash,
        firstName: payload.firstName,
        lastName: payload.lastName,
        dpi: payload.dpi,
        phone: payload.phone,
        address: payload.address,
        userType: UserType.EMPLOYEE,
        status: UserStatus.PENDING,
        emailVerified: false,
      }),
    );

    try {
      await this.userRoleRepository.save(
        this.userRoleRepository.create({
          user,
          role,
        }),
      );
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error as { driverError?: { code?: string; constraint?: string } })
          .driverError?.code === '23505' &&
        (error as { driverError?: { code?: string; constraint?: string } })
          .driverError?.constraint === 'uq_user_roles_user'
      ) {
        this.rpcError(409, 'El usuario ya tiene un rol asignado');
      }

      throw error;
    }

    const verificationToken = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 60 * 1000);

    await this.verificationTokenRepository.save(
      this.verificationTokenRepository.create({
        user,
        token: verificationToken,
        type: 'EMAIL_VERIFICATION',
        expiresAt,
      }),
    );

    await this.mailService.sendConfirmationEmail(
      user.email,
      user.username,
      verificationToken,
    );

    await this.logsService.createLog({
      userId: user.id,
      action: 'USER_REGISTERED_BY_ADMIN',
      entity: 'USER',
      entityId: String(user.id),
      details: { role: role.name },
      ...this.getLogMeta(payload),
    });

    const responseData: Record<string, unknown> = {
      id: user.id,
      username: user.username,
      email: user.email,
      status: user.status,
      createdAt: user.createdAt,
    };

    return this.success(
      201,
      'Empleado creado exitosamente. Debe verificar su correo y definir su contraseña para activar la cuenta',
      responseData,
    );
  }

  async createClient(
    payload: CreateClientDto,
  ): Promise<Record<string, unknown>> {
    const emailExists = await this.userRepository.exists({
      where: { email: payload.email },
    });

    if (emailExists) {
      this.rpcError(409, 'El correo ya está registrado');
    }

    const usernameExists = await this.userRepository.exists({
      where: { username: payload.username },
    });

    if (usernameExists) {
      this.rpcError(409, 'El username ya está registrado');
    }

    const role = await this.roleRepository.findOne({
      where: { name: 'CLIENT' },
    });

    if (!role) {
      this.rpcError(400, 'El rol CLIENT no existe');
    }

    const password = this.generateTemporaryPassword();
    const passwordHash = await bcrypt.hash(password, 10);
    const { firstName, lastName } = this.adjustClientName(
      payload.companyOrPersonName,
    );

    const user = await this.userRepository.save(
      this.userRepository.create({
        username: payload.username,
        email: payload.email,
        passwordHash,
        firstName,
        lastName,
        dpi: null,
        nit: payload.nit,
        phone: payload.phone,
        address: payload.address,
        userType: UserType.CLIENT,
        status: UserStatus.PENDING,
        emailVerified: false,
      }),
    );

    try {
      await this.userRoleRepository.save(
        this.userRoleRepository.create({
          user,
          role,
        }),
      );
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error as { driverError?: { code?: string; constraint?: string } })
          .driverError?.code === '23505' &&
        (error as { driverError?: { code?: string; constraint?: string } })
          .driverError?.constraint === 'uq_user_roles_user'
      ) {
        this.rpcError(409, 'El usuario ya tiene un rol asignado');
      }

      throw error;
    }

    const verificationToken = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await this.verificationTokenRepository.save(
      this.verificationTokenRepository.create({
        user,
        token: verificationToken,
        type: 'EMAIL_VERIFICATION',
        expiresAt,
      }),
    );

    await this.mailService.sendConfirmationEmail(
      user.email,
      user.username,
      verificationToken,
    );

    await this.logsService.createLog({
      userId: user.id,
      action: 'USER_REGISTERED_CLIENT',
      entity: 'USER',
      entityId: String(user.id),
      details: { role: role.name, nit: payload.nit },
      ...this.getLogMeta(payload),
    });

    return this.success(
      201,
      'Cliente registrado exitosamente. Debe verificar su correo y definir su contraseña para activar la cuenta',
      {
        id: user.id,
        username: user.username,
        email: user.email,
        status: user.status,
        createdAt: user.createdAt,
      },
    );
  }

  async login(payload: LoginDto): Promise<Record<string, unknown>> {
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

    const primaryRole = user.userRoles[0]?.role?.name;

    if (!primaryRole) {
      this.rpcError(403, 'Usuario sin rol asignado');
    }

    const roles = [primaryRole];
    const tokenPayload = {
      sub: user.id,
      username: user.username,
      email: user.email,
      roles,
    };

    const accessToken = await this.jwtService.signAsync(tokenPayload);

    await this.logsService.createLog({
      userId: user.id,
      action: 'LOGIN_SUCCESS',
      entity: 'AUTH',
      entityId: String(user.id),
      ...this.getLogMeta(payload),
    });

    return this.success(200, 'Inicio de sesión exitoso', {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: 86400,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: primaryRole,
        roles,
      },
    });
  }

  async verifyEmail(payload: VerifyEmailDto): Promise<Record<string, unknown>> {
    const verification = await this.verificationTokenRepository.findOne({
      where: {
        token: payload.token,
        type: 'EMAIL_VERIFICATION',
        used: false,
      },
      relations: { user: true },
    });

    if (!verification) {
      this.rpcError(404, 'Token de verificación inválido');
    }

    if (verification.expiresAt.getTime() < Date.now()) {
      this.rpcError(400, 'El token de verificación expiró');
    }

    verification.user.emailVerified = true;
    verification.used = true;

    const setupPasswordToken = randomBytes(32).toString('hex');
    const setupExpiresAt = new Date(Date.now() + 30 * 60 * 1000);

    await this.verificationTokenRepository.save(
      this.verificationTokenRepository.create({
        user: verification.user,
        token: setupPasswordToken,
        type: 'PASSWORD_SETUP',
        expiresAt: setupExpiresAt,
      }),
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

    return this.success(
      200,
      'Correo verificado. Ahora debe definir su contraseña',
      {
        userId: verification.user.id,
        emailVerified: verification.user.emailVerified,
        status: verification.user.status,
        passwordSetupToken: setupPasswordToken,
        passwordSetupExpiresAt: setupExpiresAt,
      },
    );
  }

  async resendVerification(
    payload: ResendVerificationDto,
  ): Promise<Record<string, unknown>> {
    const genericMessage =
      'Si el correo existe, se envió un nuevo token de verificación';

    const user = await this.userRepository.findOne({
      where: { email: payload.email },
    });

    if (!user || user.emailVerified) {
      return this.success(200, genericMessage);
    }

    await this.verificationTokenRepository.update(
      {
        user: { id: user.id },
        type: 'EMAIL_VERIFICATION',
        used: false,
      },
      { used: true },
    );

    const verificationToken = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await this.verificationTokenRepository.save(
      this.verificationTokenRepository.create({
        user,
        token: verificationToken,
        type: 'EMAIL_VERIFICATION',
        expiresAt,
      }),
    );

    await this.mailService.sendConfirmationEmail(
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

    return this.success(200, genericMessage);
  }

  async resendPasswordSetup(
    payload: ResendPasswordSetupDto,
  ): Promise<Record<string, unknown>> {
    const genericMessage =
      'Si el correo existe, se envió un nuevo token para definir contraseña';

    const user = await this.userRepository.findOne({
      where: { email: payload.email },
    });

    if (!user || !user.emailVerified || user.status === UserStatus.ACTIVE) {
      return this.success(200, genericMessage);
    }

    await this.verificationTokenRepository.update(
      {
        user: { id: user.id },
        type: 'PASSWORD_SETUP',
        used: false,
      },
      { used: true },
    );

    const setupPasswordToken = randomBytes(32).toString('hex');
    const setupExpiresAt = new Date(Date.now() + 30 * 60 * 1000);

    await this.verificationTokenRepository.save(
      this.verificationTokenRepository.create({
        user,
        token: setupPasswordToken,
        type: 'PASSWORD_SETUP',
        expiresAt: setupExpiresAt,
      }),
    );

    await this.mailService.sendPasswordSetupEmail(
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

    return this.success(200, genericMessage);
  }

  async forgotPassword(
    payload: ForgotPasswordDto,
  ): Promise<Record<string, unknown>> {
    const user = await this.userRepository.findOne({
      where: { email: payload.email },
    });

    if (!user) {
      this.rpcError(404, 'El correo no está registrado');
    }

    await this.verificationTokenRepository.update(
      {
        user: { id: user.id },
        type: 'PASSWORD_RESET',
        used: false,
      },
      { used: true },
    );

    const resetToken = await this.jwtService.signAsync(
      {
        sub: user.id,
        purpose: 'PASSWORD_RESET',
        nonce: randomBytes(8).toString('hex'),
      },
      { expiresIn: '2m' },
    );

    const expiresAt = new Date(Date.now() + 2 * 60 * 1000);

    await this.verificationTokenRepository.save(
      this.verificationTokenRepository.create({
        user,
        token: resetToken,
        type: 'PASSWORD_RESET',
        expiresAt,
      }),
    );

    await this.mailService.sendPasswordRecoveryEmail(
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

    return this.success(
      200,
      'Se envió un enlace de recuperación al correo registrado',
    );
  }

  async resetPassword(
    payload: ResetPasswordDto,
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

    await this.mailService.sendPasswordChangedConfirmationEmail(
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

  async setInitialPassword(
    payload: SetInitialPasswordDto,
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
        userId: setupToken.user.id,
        emailVerified: setupToken.user.emailVerified,
        status: setupToken.user.status,
      },
    );
  }

  async validateToken(token: string): Promise<Record<string, unknown>> {
    try {
      const payload = this.jwtService.verify<Record<string, unknown>>(token);

      const userId = Number(payload.sub);
      const user = await this.userRepository.findOne({
        where: { id: userId },
        relations: { userRoles: { role: true } },
      });

      if (!user) {
        this.rpcError(401, 'Token inválido o usuario no encontrado');
      }

      const primaryRole = user.userRoles[0]?.role?.name;

      if (!primaryRole) {
        this.rpcError(403, 'Usuario sin rol asignado');
      }

      const refreshedToken = await this.jwtService.signAsync({
        sub: user.id,
        username: user.username,
        email: user.email,
        roles: [primaryRole],
      });

      return this.success(200, 'Token válido', {
        valid: true,
        userId: user.id,
        roles: [primaryRole],
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: primaryRole,
          roles: [primaryRole],
        },
        token: refreshedToken,
      });
    } catch (error) {
      if (error instanceof RpcException) {
        throw error;
      }

      this.rpcError(401, 'Token inválido o expirado');
    }
  }

  private async generateUniqueUsername(
    firstName: string,
    lastName: string,
  ): Promise<string> {
    const first = this.normalizeUsernamePart(firstName);
    const last = this.normalizeUsernamePart(lastName);
    const baseUsername = `${first}.${last}`;

    let candidate = baseUsername;
    let suffix = 1;

    while (
      await this.userRepository.exists({ where: { username: candidate } })
    ) {
      candidate = `${baseUsername}${suffix}`;
      suffix += 1;
    }

    return candidate;
  }

  private normalizeUsernamePart(value: string): string {
    return value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]/g, '');
  }

  private generateTemporaryPassword(): string {
    const charset =
      'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789@#$%';
    let result = '';

    for (let index = 0; index < 12; index += 1) {
      result += charset.charAt(Math.floor(Math.random() * charset.length));
    }

    return result;
  }

  private adjustClientName(companyOrPersonName: string): {
    firstName: string;
    lastName: string;
  } {
    return {
      firstName: companyOrPersonName.trim().replace(/\s+/g, ' '),
      lastName: 'N/A',
    };
  }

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

  private rpcError(statusCode: number, message: string): never {
    throw new RpcException({
      statusCode,
      message,
    });
  }
}
