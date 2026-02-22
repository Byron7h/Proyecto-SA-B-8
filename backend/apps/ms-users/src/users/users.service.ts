import { randomBytes } from 'crypto';
import { Injectable } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { QueryFailedError, Repository } from 'typeorm';
import { VerificationTokenEntity } from '../auth/entities/verification-token.entity';
import { MailService } from '../auth/mail.service';
import { LogsService } from '../log/logs.service';
import { UserStatus, UserType } from './constants/user.constants';
import { UsersCreateClientDto } from './dto/create-client.dto';
import { UsersCreateEmployeeDto } from './dto/create-employee.dto';
import { RoleEntity } from './entities/role.entity';
import { UserRoleEntity } from './entities/user-role.entity';
import { UserEntity } from './entities/user.entity';

export type GetProfilePayload = {
  userId: number;
};

export type ListUsersPayload = {
  estado?: string;
  rol?: string;
  nombre?: string;
  correo?: string;
  page?: number;
  limit?: number;
};

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    @InjectRepository(RoleEntity)
    private readonly roleRepository: Repository<RoleEntity>,
    @InjectRepository(UserRoleEntity)
    private readonly userRoleRepository: Repository<UserRoleEntity>,
    @InjectRepository(VerificationTokenEntity)
    private readonly verificationTokenRepository: Repository<VerificationTokenEntity>,
    private readonly logsService: LogsService,
    private readonly mailService: MailService,
  ) {}

  async createEmployee(
    payload: UsersCreateEmployeeDto,
  ): Promise<Record<string, unknown>> {
    await this.ensureEmailAvailable(payload.email);

    const role = await this.getRoleByIdOrFail(payload.roleId);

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

    await this.assignRoleToUserOrFail(user, role);
    await this.createAndSendEmailVerification(user, 60 * 1000);

    await this.logsService.createLog({
      userId: user.id,
      action: 'USER_REGISTERED_BY_ADMIN',
      entity: 'USER',
      entityId: String(user.id),
      details: { rol: role.name },
      ...this.getLogMeta(payload),
    });

    return this.success(
      201,
      'Empleado creado exitosamente. Debe verificar su correo y definir su contraseña para activar la cuenta',
      this.buildCreatedUserResponse(user),
    );
  }

  async createClient(
    payload: UsersCreateClientDto,
  ): Promise<Record<string, unknown>> {
    await this.ensureEmailAvailable(payload.email);
    await this.ensureUsernameAvailable(payload.username);

    const role = await this.getRoleByNameOrFail(
      'CLIENT',
      'El rol CLIENT no existe',
    );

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

    await this.assignRoleToUserOrFail(user, role);
    await this.createAndSendEmailVerification(user, 10 * 60 * 1000);

    await this.logsService.createLog({
      userId: user.id,
      action: 'USER_REGISTERED_CLIENT',
      entity: 'USER',
      entityId: String(user.id),
      details: { rol: role.name, nit: payload.nit },
      ...this.getLogMeta(payload),
    });

    return this.success(
      201,
      'Cliente registrado exitosamente. Debe verificar su correo y definir su contraseña para activar la cuenta',
      this.buildCreatedUserResponse(user),
    );
  }

  async getProfile(
    payload: GetProfilePayload,
  ): Promise<Record<string, unknown>> {
    const user = await this.userRepository.findOne({
      where: { id: payload.userId },
      relations: { userRoles: { role: true } },
    });

    if (!user) {
      this.rpcError(404, 'Usuario no encontrado');
    }

    const primaryRole = user.userRoles[0]?.role;
    const rol = primaryRole
      ? {
          id: primaryRole.id,
          name: primaryRole.name,
          description: primaryRole.description,
          area: primaryRole.area,
        }
      : null;

    return this.success(200, 'Perfil obtenido correctamente', {
      id: user.id,
      username: user.username,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      user_type: user.userType,
      phone: user.phone,
      address: user.address,
      rol,
      status: user.status,
      emailVerified: user.emailVerified,
    });
  }

  async listUsers(payload: ListUsersPayload): Promise<Record<string, unknown>> {
    const page = payload.page ?? 1;
    const limit = payload.limit ?? 20;

    const query = this.userRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.userRoles', 'userRole')
      .leftJoinAndSelect('userRole.role', 'role');

    const statusFilter = this.parseEstado(payload.estado);
    if (statusFilter) {
      query.andWhere('user.status = :status', { status: statusFilter });
    }

    if (payload.rol) {
      query.andWhere('role.name = :rol', { rol: payload.rol });
    }

    if (payload.nombre) {
      query.andWhere(
        '(LOWER(user.firstName) LIKE :nombre OR LOWER(user.lastName) LIKE :nombre)',
        { nombre: `%${payload.nombre.toLowerCase()}%` },
      );
    }

    if (payload.correo) {
      query.andWhere('LOWER(user.email) LIKE :correo', {
        correo: `%${payload.correo.toLowerCase()}%`,
      });
    }

    query
      .orderBy('user.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [users, total] = await query.getManyAndCount();

    await this.logsService.createLog({
      action: 'USERS_LISTED',
      entity: 'USER',
      details: {
        estado: payload.estado ?? null,
        rol: payload.rol ?? null,
        nombre: payload.nombre ?? null,
        correo: payload.correo ?? null,
      },
    });

    return this.success(200, 'Usuarios obtenidos correctamente', {
      users: users.map((user) => {
        const rol = user.userRoles[0]?.role?.name ?? null;

        return {
          id: user.id,
          username: user.username,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          rol,
          status: user.status,
          createdAt: user.createdAt,
        };
      }),
      meta: {
        total,
        page,
        limit,
      },
    });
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

  private parseEstado(estado?: string): UserStatus | undefined {
    if (!estado) {
      return undefined;
    }

    const normalized = estado.trim().toUpperCase();

    if (normalized === 'ACTIVO' || normalized === 'ACTIVE') {
      return UserStatus.ACTIVE;
    }

    if (normalized === 'INACTIVO' || normalized === 'INACTIVE') {
      return UserStatus.INACTIVE;
    }

    this.rpcError(400, 'El estado debe ser Activo o Inactivo');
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

  private async ensureEmailAvailable(email: string): Promise<void> {
    const emailExists = await this.userRepository.exists({ where: { email } });

    if (emailExists) {
      this.rpcError(409, 'El correo ya está registrado');
    }
  }

  private async ensureUsernameAvailable(username: string): Promise<void> {
    const usernameExists = await this.userRepository.exists({
      where: { username },
    });

    if (usernameExists) {
      this.rpcError(409, 'El username ya está registrado');
    }
  }

  private async getRoleByIdOrFail(roleId: number): Promise<RoleEntity> {
    const role = await this.roleRepository.findOne({
      where: { id: roleId },
    });

    if (!role) {
      this.rpcError(400, 'El rol indicado no existe');
    }

    return role;
  }

  private async getRoleByNameOrFail(
    roleName: string,
    errorMessage: string,
  ): Promise<RoleEntity> {
    const role = await this.roleRepository.findOne({
      where: { name: roleName },
    });

    if (!role) {
      this.rpcError(400, errorMessage);
    }

    return role;
  }

  private async assignRoleToUserOrFail(
    user: UserEntity,
    role: RoleEntity,
  ): Promise<void> {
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
  }

  private async createAndSendEmailVerification(
    user: UserEntity,
    expiresInMs: number,
  ): Promise<void> {
    const verificationToken = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + expiresInMs);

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
  }

  private buildCreatedUserResponse(
    user: Pick<
      UserEntity,
      'id' | 'username' | 'email' | 'status' | 'createdAt'
    >,
  ): Record<string, unknown> {
    return {
      id: user.id,
      username: user.username,
      email: user.email,
      status: user.status,
      createdAt: user.createdAt,
    };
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
