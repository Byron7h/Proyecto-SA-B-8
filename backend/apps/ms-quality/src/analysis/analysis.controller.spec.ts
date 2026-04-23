/**
 * Pruebas unitarias de AnalysisService (ms-quality)
 *
 * 1. analyzeBatch — lanza ValidationFailedException cuando el lote no está en estado ANALYZING.
 *    Escenario: analista intenta registrar resultados sobre un lote pendiente o ya cerrado.
 *
 * 2. releaseBatch — lanza ValidationFailedException cuando el lote no está en estado APPROVED.
 *    Escenario: se intenta liberar un lote que aún no ha sido aprobado (o fue rechazado).
 *
 * 3. analyzeBatch — cambia el estado del lote a APPROVED cuando la decisión es APPROVED.
 *    Escenario: flujo normal de aprobación; el lote queda listo para ser liberado.
 */
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { of } from 'rxjs';
import { AnalysisService } from './analysis.service';
import { BatchReferenceEntity } from '../entities/batch-reference.entity';
import { QualityAnalysisEntity } from '../entities/quality-analysis.entity';
import { LogsService } from '../log/logs.service';
import { ValidationFailedException } from '../exceptions/validation-failed.exception';
import {
  QualityDecision,
  QualityStatus,
} from '../constants/quality-status.constants';

describe('AnalysisService', () => {
  let service: AnalysisService;

  const batchReferenceRepoMock = {
    findOne: jest.fn(),
    save: jest.fn(),
    createQueryBuilder: jest.fn(),
    update: jest.fn(),
  };
  const qualityAnalysisRepoMock = {
    create: jest.fn(),
    save: jest.fn(),
  };
  const logsServiceMock = { createLog: jest.fn() };
  const natsClientMock = { emit: jest.fn(), send: jest.fn() };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AnalysisService,
        {
          provide: getRepositoryToken(BatchReferenceEntity),
          useValue: batchReferenceRepoMock,
        },
        {
          provide: getRepositoryToken(QualityAnalysisEntity),
          useValue: qualityAnalysisRepoMock,
        },
        { provide: LogsService, useValue: logsServiceMock },
        { provide: 'QUALITY_NATS_CLIENT', useValue: natsClientMock },
      ],
    }).compile();

    service = module.get<AnalysisService>(AnalysisService);
    jest.clearAllMocks();
    natsClientMock.emit.mockReturnValue(of({}));
    natsClientMock.send.mockReturnValue(of({}));
  });

  it('analyzeBatch: lanza ValidationFailedException cuando el lote no está en estado ANALYZING', async () => {
    batchReferenceRepoMock.findOne.mockResolvedValue({
      id: 1,
      status: QualityStatus.PENDING, // estado incorrecto para analizar
    });

    await expect(
      service.analyzeBatch({
        batchReferenceId: 1,
        analystId: 2,
        decision: QualityDecision.APPROVED,
        skipAssignmentCheck: true,
      } as any),
    ).rejects.toBeInstanceOf(ValidationFailedException);
  });

  it('releaseBatch: lanza ValidationFailedException cuando el lote no está en estado APPROVED', async () => {
    batchReferenceRepoMock.findOne.mockResolvedValue({
      id: 1,
      status: QualityStatus.ANALYZING, // aún no aprobado
    });

    await expect(
      service.releaseBatch({ batchReferenceId: 1, releasedBy: 3 } as any),
    ).rejects.toBeInstanceOf(ValidationFailedException);
  });

  it('analyzeBatch: guarda el lote con estado APPROVED cuando la decisión es APPROVED', async () => {
    const loteAnalyzing = {
      id: 1,
      status: QualityStatus.ANALYZING,
      assignedTo: null,
      batchId: 'BATCH-001',
      batchNumber: 'L-001',
      productName: 'Aspirina',
    };
    const loteAprobado = { ...loteAnalyzing, status: QualityStatus.APPROVED };

    batchReferenceRepoMock.findOne.mockResolvedValue(loteAnalyzing);
    batchReferenceRepoMock.save.mockResolvedValue(loteAprobado);
    qualityAnalysisRepoMock.create.mockReturnValue({});
    qualityAnalysisRepoMock.save.mockResolvedValue({ id: 10 });
    logsServiceMock.createLog.mockResolvedValue(undefined);

    await service.analyzeBatch({
      batchReferenceId: 1,
      analystId: 2,
      decision: QualityDecision.APPROVED,
      skipAssignmentCheck: true,
      comments: 'Cumple especificaciones',
    } as any);

    // El lote debe guardarse con el nuevo estado APPROVED
    expect(batchReferenceRepoMock.save).toHaveBeenCalledTimes(1);
    const loteGuardado = batchReferenceRepoMock.save.mock.calls[0][0] as {
      status: string;
    };
    expect(loteGuardado.status).toBe(QualityStatus.APPROVED);
    expect(natsClientMock.emit).toHaveBeenCalledWith(
      'production.batches.approved.receive',
      expect.objectContaining({
        batchId: loteAprobado.batchId,
        batchNumber: loteAprobado.batchNumber,
      }),
    );
  });
});