import { Injectable } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { QualityStatus } from '../constants/quality-status.constants';
import { BatchReferenceEntity } from '../entities/batch-reference.entity';
import { LogsService } from '../log/logs.service';
import { AssignBatchDto } from './dto/assign-batch.dto';
import { ListBatchesDto } from './dto/list-batches.dto';
import { NotifyBatchDto } from './dto/notify-batch.dto';

@Injectable()
export class SamplingService {
  constructor(
    @InjectRepository(BatchReferenceEntity)
    private readonly batchReferenceRepository: Repository<BatchReferenceEntity>,
    private readonly logsService: LogsService,
  ) {}

  /**
   * Registra un lote recibido desde producción.
   * Si el lote ya existe, responde de forma idempotente sin duplicar registros.
   */
  async notifyBatch(payload: NotifyBatchDto): Promise<Record<string, unknown>> {
    const existing = await this.batchReferenceRepository.findOne({
      where: [
        { batchId: payload.batchId },
        { batchNumber: payload.batchNumber },
      ],
    });

    if (existing) {
      return this.success(200, 'El lote ya fue recibido por Quality', {
        batchReference: this.mapBatchReference(existing),
      });
    }

    const batchReference = await this.batchReferenceRepository.save(
      this.batchReferenceRepository.create({
        batchId: payload.batchId,
        batchNumber: payload.batchNumber,
        productName: payload.productName ?? null,
        productType: payload.productType ?? null,
        quantity: payload.quantity ?? null,
        unit: payload.unit ?? null,
        expirationDate: payload.expirationDate
          ? new Date(payload.expirationDate)
          : null,
        sourceUserId: payload.performedBy ?? null,
        status: QualityStatus.PENDING,
      }),
    );

    await this.logsService.createLog({
      batchReferenceId: batchReference.id,
      action: 'QUALITY_BATCH_RECEIVED',
      newStatus: QualityStatus.PENDING,
      performedBy: payload.performedBy ?? 0,
      details: {
        batchId: payload.batchId,
        batchNumber: payload.batchNumber,
      },
    });

    return this.success(201, 'Lote recibido en Quality correctamente', {
      batchReference: this.mapBatchReference(batchReference),
    });
  }

  /**
   * Lista lotes de Quality con filtros opcionales por estado y operador asignado.
   */
  async listBatches(payload: ListBatchesDto): Promise<Record<string, unknown>> {
    const query = this.batchReferenceRepository
      .createQueryBuilder('batchReference')
      .orderBy('batchReference.receivedAt', 'DESC');

    if (payload.status) {
      query.andWhere('batchReference.status = :status', {
        status: payload.status,
      });
    }

    if (payload.assignedTo) {
      query.andWhere('batchReference.assignedTo = :assignedTo', {
        assignedTo: payload.assignedTo,
      });
    }

    const batches = await query.getMany();

    return this.success(200, 'Lotes obtenidos correctamente', {
      batches: batches.map((batch) => this.mapBatchReference(batch)),
    });
  }

  /**
   * Asigna un lote pendiente a un operador y cambia su estado a ANALYZING.
   */
  async assignBatch(payload: AssignBatchDto): Promise<Record<string, unknown>> {
    const batchReference = await this.getBatchReferenceOrFail(
      payload.batchReferenceId,
    );

    if (batchReference.status !== QualityStatus.PENDING) {
      this.rpcError(400, 'Solo se pueden asignar lotes en estado PENDING');
    }

    const previousStatus = batchReference.status;

    batchReference.assignedTo = payload.operatorId;
    batchReference.assignedAt = new Date();
    batchReference.status = QualityStatus.ANALYZING;

    const updatedBatchReference =
      await this.batchReferenceRepository.save(batchReference);

    await this.logsService.createLog({
      batchReferenceId: updatedBatchReference.id,
      action: 'QUALITY_BATCH_ASSIGNED',
      previousStatus,
      newStatus: updatedBatchReference.status,
      performedBy: payload.performedBy,
      comment: payload.comment,
      details: {
        assignedTo: payload.operatorId,
      },
    });

    return this.success(200, 'Lote asignado correctamente', {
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
      productType: batchReference.productType,
      quantity: batchReference.quantity,
      unit: batchReference.unit,
      expirationDate: batchReference.expirationDate,
      sourceUserId: batchReference.sourceUserId,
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
