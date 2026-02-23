import { Inject, Injectable } from '@nestjs/common';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import { InjectRepository } from '@nestjs/typeorm';
import { firstValueFrom } from 'rxjs';
import { Repository } from 'typeorm';
import {
  QualityDecision,
  QualityStatus,
} from '../constants/quality-status.constants';
import { BatchReferenceEntity } from '../entities/batch-reference.entity';
import { QualityAnalysisEntity } from '../entities/quality-analysis.entity';
import { LogsService } from '../log/logs.service';
import { AnalyzeBatchDto } from './dto/analyze-batch.dto';
import { ReleaseBatchDto } from './dto/release-batch.dto';

@Injectable()
export class AnalysisService {
  constructor(
    @InjectRepository(BatchReferenceEntity)
    private readonly batchReferenceRepository: Repository<BatchReferenceEntity>,
    @InjectRepository(QualityAnalysisEntity)
    private readonly qualityAnalysisRepository: Repository<QualityAnalysisEntity>,
    private readonly logsService: LogsService,
    @Inject('QUALITY_NATS_CLIENT')
    private readonly natsClient: ClientProxy,
  ) {}

  /**
   * Registra el análisis de un lote en estado ANALYZING y lo mueve a APPROVED o REJECTED.
   * Si se rechaza, emite un evento a Production con el motivo.
   */
  async analyzeBatch(
    payload: AnalyzeBatchDto,
  ): Promise<Record<string, unknown>> {
    const batchReference = await this.getBatchReferenceOrFail(
      payload.batchReferenceId,
    );

    if (batchReference.status !== QualityStatus.ANALYZING) {
      this.rpcError(
        400,
        'El lote debe estar en estado ANALYZING para analizarlo',
      );
    }

    if (
      batchReference.assignedTo &&
      batchReference.assignedTo !== payload.analystId
    ) {
      this.rpcError(403, 'El analista no está asignado a este lote');
    }

    const nextStatus =
      payload.decision === QualityDecision.APPROVED
        ? QualityStatus.APPROVED
        : QualityStatus.REJECTED;

    const previousStatus = batchReference.status;

    batchReference.status = nextStatus;
    const updatedBatchReference =
      await this.batchReferenceRepository.save(batchReference);

    await this.qualityAnalysisRepository.save(
      this.qualityAnalysisRepository.create({
        batchReference: updatedBatchReference,
        analystId: payload.analystId,
        analysisType: payload.analysisType ?? null,
        results: payload.results ?? null,
        comments: payload.comments ?? null,
        decision: payload.decision,
      }),
    );

    await this.logsService.createLog({
      batchReferenceId: updatedBatchReference.id,
      action: 'QUALITY_BATCH_ANALYZED',
      previousStatus,
      newStatus: updatedBatchReference.status,
      performedBy: payload.analystId,
      comment: payload.comments,
      details: {
        decision: payload.decision,
      },
    });

    if (payload.decision === QualityDecision.REJECTED) {
      await firstValueFrom(
        this.natsClient.emit('production.batches.reject.receive', {
          batchId: updatedBatchReference.batchId,
          batchNumber: updatedBatchReference.batchNumber,
          reason: payload.comments ?? 'Rechazado por control de calidad',
        }),
      );
    }

    return this.success(200, 'Análisis registrado correctamente', {
      batchReference: this.mapBatchReference(updatedBatchReference),
    });
  }

  /**
   * Libera un lote aprobado, registra auditoría y notifica a Inventory.
   */
  async releaseBatch(
    payload: ReleaseBatchDto,
  ): Promise<Record<string, unknown>> {
    const batchReference = await this.getBatchReferenceOrFail(
      payload.batchReferenceId,
    );

    if (batchReference.status !== QualityStatus.APPROVED) {
      this.rpcError(400, 'Solo se pueden liberar lotes aprobados');
    }

    const previousStatus = batchReference.status;

    batchReference.status = QualityStatus.RELEASED;
    batchReference.releasedAt = new Date();
    const updatedBatchReference =
      await this.batchReferenceRepository.save(batchReference);

    await this.logsService.createLog({
      batchReferenceId: updatedBatchReference.id,
      action: 'QUALITY_BATCH_RELEASED',
      previousStatus,
      newStatus: updatedBatchReference.status,
      performedBy: payload.performedBy,
      comment: payload.comment,
    });

    await firstValueFrom(
      this.natsClient.emit('inventory.batches.receive', {
        batchId: updatedBatchReference.batchId,
        batchNumber: updatedBatchReference.batchNumber,
        productName: updatedBatchReference.productName,
      }),
    );

    return this.success(200, 'Lote liberado y enviado a inventario', {
      batchReference: this.mapBatchReference(updatedBatchReference),
    });
  }

  /**
   * Obtiene un lote por ID o lanza error RPC 404 si no existe.
   */
  private async getBatchReferenceOrFail(
    batchReferenceId: number,
  ): Promise<BatchReferenceEntity> {
    const batchReference = await this.batchReferenceRepository.findOne({
      where: { id: batchReferenceId },
    });

    if (!batchReference) {
      this.rpcError(404, 'Lote no encontrado en Quality');
    }

    return batchReference;
  }

  /**
   * Normaliza la entidad de lote para la respuesta del microservicio.
   */
  private mapBatchReference(
    batchReference: BatchReferenceEntity,
  ): Record<string, unknown> {
    return {
      id: batchReference.id,
      batchId: batchReference.batchId,
      batchNumber: batchReference.batchNumber,
      productName: batchReference.productName,
      status: batchReference.status,
      assignedTo: batchReference.assignedTo,
      assignedAt: batchReference.assignedAt,
      releasedAt: batchReference.releasedAt,
      receivedAt: batchReference.receivedAt,
    };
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

  /**
   * Lanza una excepción RPC con formato estándar para el gateway.
   */
  private rpcError(statusCode: number, message: string): never {
    throw new RpcException({
      statusCode,
      message,
    });
  }
}
