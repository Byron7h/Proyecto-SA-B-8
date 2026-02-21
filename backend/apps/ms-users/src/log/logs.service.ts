import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateLogDto } from './dto/create-log.dto';
import { ActivityLogEntity } from './entities/activity-log.entity';
import { UserEntity } from '../users/entities/user.entity';

@Injectable()
export class LogsService {
  constructor(
    @InjectRepository(ActivityLogEntity)
    private readonly activityLogRepository: Repository<ActivityLogEntity>,
  ) {}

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
}
