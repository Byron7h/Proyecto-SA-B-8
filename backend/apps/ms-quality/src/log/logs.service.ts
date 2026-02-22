import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BatchReferenceEntity } from '../entities/batch-reference.entity';
import { QualityActivityLogEntity } from '../entities/quality-activity-log.entity';
import { CreateQualityLogDto } from './dto/create-quality-log.dto';

@Injectable()
export class LogsService {
  constructor(
    @InjectRepository(QualityActivityLogEntity)
    private readonly qualityLogRepository: Repository<QualityActivityLogEntity>,
  ) {}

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
  }
}
