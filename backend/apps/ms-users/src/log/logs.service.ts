import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateLogDto } from './dto/create-log.dto';
import { LogsListLogsDto } from './dto/list-logs.dto';
import { ActivityLogEntity } from './entities/activity-log.entity';
import { UserEntity } from '../users/entities/user.entity';

@Injectable()
export class LogsService {
  constructor(
    @InjectRepository(ActivityLogEntity)
    private readonly activityLogRepository: Repository<ActivityLogEntity>,
  ) {}

  /** Registra un evento de auditoría en activity_logs. */
  async createLog(payload: CreateLogDto): Promise<void> {
    const log = this.activityLogRepository.create({
      user: payload.userId ? ({ id: payload.userId } as UserEntity) : null,
      action: payload.action,
      entity: payload.entity ?? null,
      entityId: payload.entityId ?? null,
      details: payload.details ?? null,
      ipAddress: payload.ipAddress ?? null,
      userAgent: payload.userAgent ?? null,
    });

    await this.activityLogRepository.save(log);
  }

  /** Obtiene logs con filtros opcionales y paginación. */
  async listLogs(payload: LogsListLogsDto): Promise<Record<string, unknown>> {
    const page = payload.page ?? 1;
    const limit = payload.limit ?? 20;

    const query = this.activityLogRepository
      .createQueryBuilder('log')
      .leftJoinAndSelect('log.user', 'user');

    if (payload.action) {
      query.andWhere('log.action = :action', { action: payload.action });
    }

    if (payload.entity) {
      query.andWhere('log.entity = :entity', { entity: payload.entity });
    }

    if (payload.userId) {
      query.andWhere('user.id = :userId', { userId: payload.userId });
    }

    query
      .orderBy('log.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [logs, total] = await query.getManyAndCount();

    return {
      statusCode: 200,
      message: 'Logs obtenidos correctamente',
      data: {
        logs: logs.map((log) => ({
          id: log.id,
          userId: log.user?.id ?? null,
          action: log.action,
          entity: log.entity,
          entityId: log.entityId,
          details: log.details,
          ipAddress: log.ipAddress,
          userAgent: log.userAgent,
          createdAt: log.createdAt,
        })),
        meta: {
          total,
          page,
          limit,
        },
      },
    };
  }
}
