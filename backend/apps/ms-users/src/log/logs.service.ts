import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository } from 'typeorm';
import { CreateLogDto } from './dto/create-log.dto';
import { LogsListLogsDto } from './dto/list-logs.dto';
import { ActivityLogEntity } from './entities/activity-log.entity';
import { UserEntity } from '../users/entities/user.entity';

@Injectable()
export class LogsService {
  private readonly logger = new Logger(LogsService.name);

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

    this.logger.log({
      message: `Log de auditoria persistido: accion=${payload.action}`,
      service: 'ms-users',
      traceId: null,
    });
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

    if (payload.domain?.toUpperCase() === 'TICKETS') {
      query.andWhere(
        new Brackets((qb) => {
          qb.where('log.action LIKE :ticketActionPrefix', {
            ticketActionPrefix: 'TICKET_%',
          }).orWhere('log.entity = :ticketEntity', {
            ticketEntity: 'TICKET',
          });
        }),
      );
    }

    if (payload.fechaInicio) {
      query.andWhere('log.createdAt >= :fechaInicio', {
        fechaInicio: this.parseRangeStart(payload.fechaInicio),
      });
    }

    if (payload.fechaFin) {
      query.andWhere('log.createdAt <= :fechaFin', {
        fechaFin: this.parseRangeEnd(payload.fechaFin),
      });
    }

    if (payload.userId) {
      query.andWhere('user.id = :userId', { userId: payload.userId });
    }

    query
      .orderBy('log.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [logs, total] = await query.getManyAndCount();

    this.logger.log({
      message: `Consulta de logs completada. Total registros: ${total}`,
      service: 'ms-users',
      traceId: null,
    });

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

  private parseRangeStart(dateText: string): Date {
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateText)) {
      return new Date(`${dateText}T00:00:00.000Z`);
    }

    return new Date(dateText);
  }

  private parseRangeEnd(dateText: string): Date {
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateText)) {
      return new Date(`${dateText}T23:59:59.999Z`);
    }

    return new Date(dateText);
  }
}
