import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { QualityStatus } from '../constants/quality-status.constants';
import { BatchReferenceEntity } from '../entities/batch-reference.entity';
import { QualityActivityLogEntity } from '../entities/quality-activity-log.entity';
import { CreateQualityLogDto } from './dto/create-quality-log.dto';
import { ListQualityLogsDto } from './dto/list-quality-logs.dto';

@Injectable()
export class LogsService {
  // Logs de auditoria del propio modulo quality.
  private readonly logger = new Logger(LogsService.name);

  constructor(
    @InjectRepository(QualityActivityLogEntity)
    private readonly qualityLogRepository: Repository<QualityActivityLogEntity>,
  ) {}

  /**
   * Persiste un registro de auditoría de Quality con estado previo/nuevo y metadatos.
   */
  async createLog(payload: CreateQualityLogDto): Promise<void> {
    const log = this.qualityLogRepository.create({
      batchReference: payload.batchReferenceId
        ? ({ id: payload.batchReferenceId } as BatchReferenceEntity)
        : null,
      action: payload.action,
      previousStatus: payload.previousStatus ?? null,
      newStatus: payload.newStatus ?? null,
      performedBy: payload.performedBy,
      comment: payload.comment ?? null,
      details: payload.details ?? null,
    });

    await this.qualityLogRepository.save(log);

    // INFO para confirmar persistencia de eventos de auditoria.
    this.logger.log({
      message: `Log de calidad persistido: accion=${payload.action}`,
      service: 'ms-quality',
      traceId: null,
    });
  }

  /**
   * Lista logs de Quality con filtros opcionales y paginación.
   */
  async listLogs(
    payload: ListQualityLogsDto,
  ): Promise<Record<string, unknown>> {
    const page = this.toPositiveInt(payload.page, 1) ?? 1;
    const limit = this.toPositiveInt(payload.limit, 50) ?? 50;
    const skip = (page - 1) * limit;

    const batchReferenceId = this.toPositiveInt(payload.batchReferenceId);
    const performedBy = this.toPositiveInt(payload.performedBy);
    const action = this.toOptionalString(payload.action);
    const status = this.toQualityStatus(payload.status);

    const query = this.qualityLogRepository
      .createQueryBuilder('log')
      .leftJoinAndSelect('log.batchReference', 'batchReference')
      .orderBy('log.createdAt', 'DESC')
      .skip(skip)
      .take(limit);

    if (batchReferenceId !== undefined) {
      query.andWhere('batchReference.id = :batchReferenceId', {
        batchReferenceId,
      });
    }

    if (performedBy !== undefined) {
      query.andWhere('log.performedBy = :performedBy', {
        performedBy,
      });
    }

    if (action) {
      query.andWhere('log.action = :action', { action });
    }

    if (status) {
      query.andWhere(
        '(log.previousStatus = :status OR log.newStatus = :status)',
        { status },
      );
    }

    const [logs, total] = await query.getManyAndCount();

    this.logger.log({
      message: `Consulta de logs de calidad completada. Total registros: ${total}`,
      service: 'ms-quality',
      traceId: null,
    });

    return this.success(200, 'Logs de Quality obtenidos correctamente', {
      logs: logs.map((log) => ({
        id: log.id,
        batchReferenceId: log.batchReference?.id ?? null,
        action: log.action,
        previousStatus: log.previousStatus,
        newStatus: log.newStatus,
        performedBy: log.performedBy,
        comment: log.comment,
        details: log.details,
        createdAt: log.createdAt,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  }

  /**
   * Convierte un valor a entero positivo; permite fallback cuando aplica.
   */
  private toPositiveInt(value: unknown, fallback?: number): number | undefined {
    if (typeof value === 'number' && Number.isInteger(value) && value > 0) {
      return value;
    }

    if (typeof value === 'string') {
      const parsed = Number.parseInt(value, 10);
      if (Number.isInteger(parsed) && parsed > 0) {
        return parsed;
      }
    }

    return fallback;
  }

  /**
   * Normaliza un string opcional eliminando espacios en extremos.
   */
  private toOptionalString(value: unknown): string | undefined {
    if (typeof value !== 'string') {
      return undefined;
    }

    const normalized = value.trim();
    return normalized.length > 0 ? normalized : undefined;
  }

  /**
   * Valida y convierte un valor al enum de estado de Quality.
   */
  private toQualityStatus(value: unknown): QualityStatus | undefined {
    if (typeof value !== 'string') {
      return undefined;
    }

    const allowed = new Set<string>(Object.values(QualityStatus));
    return allowed.has(value) ? (value as QualityStatus) : undefined;
  }

  /**
   * Construye una respuesta estándar con statusCode, message y data opcional.
   */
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
}
