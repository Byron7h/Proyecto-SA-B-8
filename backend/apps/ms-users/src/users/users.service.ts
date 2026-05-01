import { randomBytes } from 'crypto';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { QueryFailedError, Repository } from 'typeorm';
import { VerificationTokenEntity } from '../auth/entities/verification-token.entity';
import { LogsService } from '../log/logs.service';
import { UserStatus, UserType } from './constants/user.constants';
import { UsersCreateClientDto } from './dto/create-client.dto';
import { UsersCreateEmployeeDto } from './dto/create-employee.dto';
import { UsersDeactivateUserDto } from './dto/deactivate-user.dto';
import { UsersGetProfileDto } from './dto/get-profile.dto';
import { UsersListUserOptionsDto } from './dto/list-user-options.dto';
import { UsersListUsersDto } from './dto/list-users.dto';
import { UsersReactivateUserDto } from './dto/reactivate-user.dto';
import { RoleEntity } from './entities/role.entity';
import { UserRoleEntity } from './entities/user-role.entity';
import { UserEntity } from './entities/user.entity';
import { UsersUpdateProfileDto } from './dto/update-profile.dto';
import { OptionDto } from './dto/option.dto';
import {
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { ResourceNotFoundException } from '../exceptions/resource-not-found.exception';
import { ValidationFailedException } from '../exceptions/validation-failed.exception';

@Injectable()
export class UsersService {
  // INFO para operaciones exitosas de gestion de usuarios.
  private readonly logger = new Logger(UsersService.name);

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
    @Inject('MS_NOTIFICATIONS_CLIENT')
    private readonly notificationsClient: ClientProxy,
  ) {}

  /** Crea un usuario interno con rol asignado y envío de verificación por correo. */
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

    // Log funcional para trazabilidad de alta de empleados.
    this.logger.log({
      message: `Empleado creado exitosamente: ${user.username}`,
      service: 'ms-users',
      traceId: null,
    });

    return this.success(
      201,
      'Empleado creado exitosamente. Debe verificar su correo y definir su contraseña para activar la cuenta',
      this.buildCreatedUserResponse(user),
    );
  }

  /** Registra un cliente externo con rol CLIENT y flujo de activación inicial. */
  async createClient(
    payload: UsersCreateClientDto,
  ): Promise<Record<string, unknown>> {
    await this.ensureEmailAvailable(payload.email);
    await this.ensureUsernameAvailable(payload.username);

    const role = await this.getRoleByNameOrFail(
      UserType.CLIENT,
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

    this.logger.log({
      message: `Cliente creado exitosamente: ${user.username}`,
      service: 'ms-users',
      traceId: null,
    });

    return this.success(
      201,
      'Cliente registrado exitosamente. Debe verificar su correo y definir su contraseña para activar la cuenta',
      this.buildCreatedUserResponse(user),
    );
  }

  /** Obtiene el perfil del usuario junto con su rol principal y metadatos de estado. */
  async getProfile(
    payload: UsersGetProfileDto,
  ): Promise<Record<string, unknown>> {
    const user = await this.getUserWithRoleOrFail(payload.userId);

    return this.success(
      200,
      'Perfil obtenido correctamente',
      this.buildUserProfileResponse(user),
    );
  }

  /** Actualiza el perfil aplicando reglas por tipo de usuario y validaciones de unicidad. */
  async updateProfile(
    payload: UsersUpdateProfileDto,
  ): Promise<Record<string, unknown>> {
    const user = await this.getUserWithRoleOrFail(payload.userId);

    const hasFieldsToUpdate = [
      payload.email,
      payload.phone,
      payload.address,
      payload.nit,
      payload.username,
    ].some((value) => value !== undefined);

    if (!hasFieldsToUpdate) {
      this.rpcError(400, 'Debe enviar al menos un campo para actualizar');
    }

    this.validateProfileUpdatePermissions(user.userType, payload);

    if (payload.email !== undefined && payload.email !== user.email) {
      await this.ensureEmailAvailable(payload.email);
      user.email = payload.email;
      user.emailVerified = false;
    }

    if (payload.phone !== undefined) {
      user.phone = payload.phone;
    }

    if (payload.address !== undefined) {
      user.address = payload.address;
    }

    if (payload.nit !== undefined) {
      user.nit = payload.nit;
    }

    if (payload.username !== undefined && payload.username !== user.username) {
      await this.ensureUsernameAvailable(payload.username);
      user.username = payload.username;
    }

    const updatedUser = await this.userRepository.save(user);

    await this.logsService.createLog({
      userId: updatedUser.id,
      action: 'USER_PROFILE_UPDATED',
      entity: 'USER',
      entityId: String(updatedUser.id),
      details: {
        user_type: updatedUser.userType,
      },
      ...this.getLogMeta(payload),
    });

    this.logger.log({
      message: `Perfil actualizado para usuario ${updatedUser.username}`,
      service: 'ms-users',
      traceId: null,
    });

    return this.success(
      200,
      'Perfil actualizado correctamente',
      this.buildUserProfileResponse(updatedUser),
    );
  }

  /** Lista usuarios con filtros opcionales, paginación y auditoría de consulta. */
  async listUsers(
    payload: UsersListUsersDto,
  ): Promise<Record<string, unknown>> {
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
          deactivatedAt: user.deactivatedAt,
          deactivationReason: user.deactivationReason,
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

  /** Lista el catálogo de roles disponibles en el sistema. */
  async listRoles(): Promise<Record<string, unknown>> {
    const roles = await this.roleRepository.find({
      order: { id: 'ASC' },
    });

    return this.success(200, 'Roles obtenidos correctamente', {
      roles: roles.map((role) => ({
        id: role.id,
        name: role.name,
        description: role.description,
        area: role.area,
        createdAt: role.createdAt,
      })),
    });
  }

  /** Lista opciones de usuarios para combos con filtros reutilizables por rol y estado. */
  async listUserOptions(
    payload: UsersListUserOptionsDto = {},
  ): Promise<Record<string, unknown>> {
    const roleName = payload.rol?.trim();
    const status = payload.estado ?? UserStatus.ACTIVE;

    const query = this.userRepository
      .createQueryBuilder('user')
      .leftJoin('user.userRoles', 'userRole')
      .leftJoin('userRole.role', 'role')
      .andWhere('user.status = :status', { status })
      .orderBy('user.firstName', 'ASC')
      .addOrderBy('user.lastName', 'ASC');

    if (roleName) {
      query.andWhere('role.name = :roleName', { roleName });
    }

    const users = await query.getMany();

    const options: OptionDto[] = users.map((user) => {
      return {
        value: user.id,
        label: `ID:${user.id} - ${user.username} `,
      };
    });

    return this.success(200, 'Opciones de usuarios obtenidas correctamente', {
      options,
    });
  }

  /** Desactiva un usuario sin eliminarlo físicamente, guardando fecha y motivo. */
  async deactivateUser(
    payload: UsersDeactivateUserDto,
  ): Promise<Record<string, unknown>> {
    const user = await this.getUserWithRoleOrFail(payload.userId);

    if (user.status === UserStatus.INACTIVE) {
      this.rpcError(400, 'El usuario ya se encuentra inactivo');
    }

    user.status = UserStatus.INACTIVE;
    user.deactivatedAt = new Date();
    user.deactivationReason = payload.reason.trim();

    const updatedUser = await this.userRepository.save(user);

    await this.logsService.createLog({
      userId: Number(payload.performedByUserId),
      action: 'USER_DEACTIVATED',
      entity: 'USER',
      entityId: String(updatedUser.id),
      details: {
        targetUserId: updatedUser.id,
        reason: updatedUser.deactivationReason,
      },
      ...this.getLogMeta(payload),
    });

    this.logger.log({
      message: `Usuario desactivado: ${updatedUser.username}`,
      service: 'ms-users',
      traceId: null,
    });

    return this.success(
      200,
      'Usuario desactivado correctamente',
      this.buildUserProfileResponse(updatedUser),
    );
  }

  /** Reactiva un usuario inactivo; operación permitida únicamente para rol ADMIN. */
  async reactivateUser(
    payload: UsersReactivateUserDto,
  ): Promise<Record<string, unknown>> {
    const user = await this.getUserWithRoleOrFail(payload.userId);

    if (user.status !== UserStatus.INACTIVE) {
      this.rpcError(400, 'Solo se pueden reactivar usuarios inactivos');
    }

    user.status = UserStatus.ACTIVE;
    user.deactivatedAt = null;
    user.deactivationReason = null;

    const updatedUser = await this.userRepository.save(user);

    await this.logsService.createLog({
      userId: Number(payload.performedByUserId),
      action: 'USER_REACTIVATED',
      entity: 'USER',
      entityId: String(updatedUser.id),
      details: {
        targetUserId: updatedUser.id,
      },
      ...this.getLogMeta(payload),
    });

    this.logger.log({
      message: `Usuario reactivado: ${updatedUser.username}`,
      service: 'ms-users',
      traceId: null,
    });

    return this.success(
      200,
      'Usuario reactivado correctamente',
      this.buildUserProfileResponse(updatedUser),
    );
  }

  /** Genera un username único a partir de nombre y apellido. */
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

  /** Normaliza una porción de texto para formar usernames seguros y consistentes. */
  private normalizeUsernamePart(value: string): string {
    return value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]/g, '');
  }

  /** Busca un usuario con su rol principal o lanza error 404 si no existe. */
  private async getUserWithRoleOrFail(userId: number): Promise<UserEntity> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { userRoles: { role: true } },
    });

    if (!user) {
      this.rpcError(404, 'Usuario no encontrado');
    }

    return user;
  }

  /** Construye la respuesta de perfil unificada para endpoints de usuario. */
  private buildUserProfileResponse(user: UserEntity): Record<string, unknown> {
    const primaryRole = user.userRoles[0]?.role;
    const rol = primaryRole
      ? {
          id: primaryRole.id,
          name: primaryRole.name,
          description: primaryRole.description,
          area: primaryRole.area,
        }
      : null;

    return {
      id: user.id,
      username: user.username,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      user_type: user.userType,
      nit: user.nit,
      phone: user.phone,
      address: user.address,
      rol,
      status: user.status,
      deactivatedAt: user.deactivatedAt,
      deactivationReason: user.deactivationReason,
      emailVerified: user.emailVerified,
    };
  }

  /** Restringe los campos editables según el tipo de usuario. */
  private validateProfileUpdatePermissions(
    userType: UserType,
    payload: UsersUpdateProfileDto,
  ): void {
    const internalForbidden: Array<
      keyof Pick<UsersUpdateProfileDto, 'nit' | 'username'>
    > = ['nit', 'username'];

    if (userType !== UserType.CLIENT) {
      const invalidField = internalForbidden.find(
        (field) => payload[field] !== undefined,
      );

      if (invalidField) {
        this.rpcError(
          400,
          'Para usuarios internos solo se permite actualizar correo, teléfono y dirección',
        );
      }
    }
  }

  /** Convierte el filtro de estado de entrada al enum interno permitido. */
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

  /** Genera una contraseña temporal aleatoria para usuarios recién creados. */
  private generateTemporaryPassword(): string {
    const charset =
      'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789@#$%';
    let result = '';

    for (let index = 0; index < 12; index += 1) {
      result += charset.charAt(Math.floor(Math.random() * charset.length));
    }

    return result;
  }

  /** Verifica que el correo no exista previamente en el sistema. */
  private async ensureEmailAvailable(email: string): Promise<void> {
    const emailExists = await this.userRepository.exists({ where: { email } });

    if (emailExists) {
      this.rpcError(409, 'El correo ya está registrado');
    }
  }

  /** Verifica que el username no esté ocupado por otro usuario. */
  private async ensureUsernameAvailable(username: string): Promise<void> {
    const usernameExists = await this.userRepository.exists({
      where: { username },
    });

    if (usernameExists) {
      this.rpcError(409, 'El username ya está registrado');
    }
  }

  /** Obtiene un rol por ID o lanza error si no existe. */
  private async getRoleByIdOrFail(roleId: number): Promise<RoleEntity> {
    const role = await this.roleRepository.findOne({
      where: { id: roleId },
    });

    if (!role) {
      this.rpcError(400, 'El rol indicado no existe');
    }

    return role;
  }

  /** Obtiene un rol por nombre o retorna el mensaje de error indicado. */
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

  /** Asigna un rol al usuario controlando conflictos de unicidad en user_roles. */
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

  /** Genera y envía token de verificación de correo con expiración configurable. */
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

    const frontendBaseUrl = process.env.FRONTEND_URL ?? 'http://localhost:5173';
    const confirmationUrl = `${frontendBaseUrl}/auth/verify-email?token=${encodeURIComponent(verificationToken)}`;

    this.notificationsClient.emit('notifications.email.send', {
      to: user.email,
      templateKey: 'auth.confirm-email',
      variables: {
        username: user.username,
        actionUrl: confirmationUrl,
      },
    });
  }

  /** Construye la respuesta estándar al crear un usuario. */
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

  /** Ajusta el nombre de cliente para guardar firstName/lastName en formato interno. */
  private adjustClientName(companyOrPersonName: string): {
    firstName: string;
    lastName: string;
  } {
    return {
      firstName: companyOrPersonName.trim().replace(/\s+/g, ' '),
      lastName: 'N/A',
    };
  }

  /** Extrae metadatos de request para auditoría. */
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

  /** Estandariza respuestas exitosas del servicio. */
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
}
