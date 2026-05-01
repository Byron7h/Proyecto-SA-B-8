import { Inject, Injectable, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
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
import { ResourceNotFoundException } from '../exceptions/resource-not-found.exception';
import { ValidationFailedException } from '../exceptions/validation-failed.exception';

@Injectable()
export class AnalysisService {
  // Logs de operaciones exitosas; los errores se centralizan en el filtro global.
  private readonly logger = new Logger(AnalysisService.name);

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
      // Excepcion tipada para que el filtro global registre como warn (4xx).
      throw new ValidationFailedException(
        'El lote debe estar en estado ANALYZING para analizarlo',
      );
    }

    if (
      batchReference.assignedTo &&
      batchReference.assignedTo !== payload.analystId &&
      !payload.skipAssignmentCheck
    ) {
      throw new ValidationFailedException(
        'El analista no esta asignado a este lote',
      );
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

    if (payload.decision === QualityDecision.APPROVED) {
      await firstValueFrom(
        this.natsClient.emit('production.batches.approved.receive', {
          batchId: updatedBatchReference.batchId,
          batchNumber: updatedBatchReference.batchNumber,
          note: payload.comments ?? 'Aprobado por control de calidad',
        }),
      );
    }

    this.logger.log({
      // INFO: evento exitoso de negocio.
      message: `Analisis registrado para lote ${updatedBatchReference.batchNumber} con decision ${payload.decision}`,
      service: 'ms-quality',
      traceId: null,
    });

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
      throw new ValidationFailedException(
        'Solo se pueden liberar lotes aprobados',
      );
    }

    const releaseInstant = new Date();
    const releaseResult = await this.batchReferenceRepository
      .createQueryBuilder()
      .update(BatchReferenceEntity)
      .set({
        status: QualityStatus.RELEASED,
        releasedAt: releaseInstant,
      })
      .where('id = :id', { id: payload.batchReferenceId })
      .andWhere('status = :status', { status: QualityStatus.APPROVED })
      .execute();

    if (!releaseResult.affected) {
      throw new ValidationFailedException(
        'El lote ya fue liberado por otra operacion',
      );
    }

    const updatedBatchReference = await this.getBatchReferenceOrFail(
      payload.batchReferenceId,
    );

    await this.logsService.createLog({
      batchReferenceId: updatedBatchReference.id,
      action: 'QUALITY_BATCH_RELEASED',
      previousStatus: QualityStatus.APPROVED,
      newStatus: updatedBatchReference.status,
      performedBy: payload.performedBy,
      comment: payload.comment,
    });

    const notificationMarkInstant = new Date();
    const notificationMarkResult = await this.batchReferenceRepository
      .createQueryBuilder()
      .update(BatchReferenceEntity)
      .set({
        inventoryNotifiedAt: notificationMarkInstant,
      })
      .where('id = :id', { id: payload.batchReferenceId })
      .andWhere('inventory_notified_at IS NULL')
      .execute();

    if (!notificationMarkResult.affected) {
      this.logger.log({
        message: `Lote ${updatedBatchReference.batchNumber} ya estaba marcado como notificado a inventario`,
        service: 'ms-quality',
        traceId: null,
      });

      return this.success(
        200,
        'Lote liberado (evento a inventario ya enviado previamente)',
        {
          batchReference: this.mapBatchReference(updatedBatchReference),
        },
      );
    }

    await firstValueFrom(
      this.natsClient.emit('inventory.batches.receive', {
        nombreProducto: updatedBatchReference.productName,
        tipoProducto: updatedBatchReference.productType,
        cantidad: updatedBatchReference.quantity,
        unidad: updatedBatchReference.unit,
        numeroLote: updatedBatchReference.batchNumber,
        fechaVencimiento: updatedBatchReference.expirationDate
          ? updatedBatchReference.expirationDate.toISOString()
          : null,
        usuarioId: payload.performedBy,
      }),
    );

    this.logger.log({
      message: `Lote ${updatedBatchReference.batchNumber} liberado y notificado a inventario`,
      service: 'ms-quality',
      traceId: null,
    });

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
      throw new ResourceNotFoundException('Lote', 'id', batchReferenceId);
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
      productType: batchReference.productType,
      quantity: batchReference.quantity,
      unit: batchReference.unit,
      expirationDate: batchReference.expirationDate,
      sourceUserId: batchReference.sourceUserId,
      status: batchReference.status,
      assignedTo: batchReference.assignedTo,
      assignedAt: batchReference.assignedAt,
      releasedAt: batchReference.releasedAt,
      inventoryNotifiedAt: batchReference.inventoryNotifiedAt,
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

}
