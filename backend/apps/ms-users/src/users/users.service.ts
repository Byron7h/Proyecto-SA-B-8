import { Injectable } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LogsService } from '../log/logs.service';
import { GetProfileDto } from './dto/get-profile.dto';
import { ListUsersDto } from './dto/list-users.dto';
import { UserEntity } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    private readonly logsService: LogsService,
  ) {}

  async getProfile(payload: GetProfileDto): Promise<Record<string, unknown>> {
    const user = await this.userRepository.findOne({
      where: { id: payload.userId },
      relations: { userRoles: { role: true } },
    });

    if (!user) {
      this.rpcError(404, 'Usuario no encontrado');
    }

    const role = user.userRoles[0]?.role?.name ?? null;

    return this.success(200, 'Perfil obtenido correctamente', {
      id: user.id,
      username: user.username,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      address: user.address,
      role,
      roles: role ? [role] : [],
      status: user.status,
      emailVerified: user.emailVerified,
    });
  }

  async listUsers(payload: ListUsersDto): Promise<Record<string, unknown>> {
    const page = payload.page ?? 1;
    const limit = payload.limit ?? 20;

    const query = this.userRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.userRoles', 'userRole')
      .leftJoinAndSelect('userRole.role', 'role');

    if (payload.status) {
      query.andWhere('user.status = :status', { status: payload.status });
    }

    if (payload.role) {
      query.andWhere('role.name = :role', { role: payload.role });
    }

    if (payload.search) {
      query.andWhere(
        '(LOWER(user.firstName) LIKE :search OR LOWER(user.lastName) LIKE :search OR LOWER(user.email) LIKE :search)',
        { search: `%${payload.search.toLowerCase()}%` },
      );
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
        status: payload.status ?? null,
        role: payload.role ?? null,
        search: payload.search ?? null,
      },
    });

    return this.success(200, 'Usuarios obtenidos correctamente', {
      users: users.map((user) => {
        const role = user.userRoles[0]?.role?.name ?? null;

        return {
          id: user.id,
          username: user.username,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role,
          roles: role ? [role] : [],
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
