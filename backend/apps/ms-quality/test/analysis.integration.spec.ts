import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { of } from 'rxjs';
import { AnalysisController } from '../src/analysis/analysis.controller';
import { AnalysisService } from '../src/analysis/analysis.service';
import { BatchReferenceEntity } from '../src/entities/batch-reference.entity';
import { QualityAnalysisEntity } from '../src/entities/quality-analysis.entity';
import { LogsService } from '../src/log/logs.service';
import { ValidationFailedException } from '../src/exceptions/validation-failed.exception';
import {
  QualityDecision,
  QualityStatus,
} from '../src/constants/quality-status.constants';

/**
 * MS Quality Analysis - Integración Controlador + Servicio (mocks de repositorio)
 * Evalúa: análisis de lotes, cambio de estado, emisión de eventos de rechazo
 */
describe('AnalysisController integration', () => {
  let controller: AnalysisController;

  const batchReferenceRepoMock = {
    findOne: jest.fn(),
    save: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const qualityAnalysisRepoMock = {
    create: jest.fn(),
    save: jest.fn(),
  };

  const logsServiceMock = {
    createLog: jest.fn(),
  };

  const natsClientMock = {
    emit: jest.fn(),
  };

  beforeEach(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      controllers: [AnalysisController],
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
        {
          provide: LogsService,
          useValue: logsServiceMock,
        },
        {
          provide: 'QUALITY_NATS_CLIENT',
          useValue: natsClientMock,
        },
      ],
    }).compile();

    controller = moduleRef.get<AnalysisController>(AnalysisController);
    jest.clearAllMocks();
  });

  // Valida cambio de estado a REJECTED y emisión de evento a producción
  it('analyzeBatch updates quality state and notifies production when rejected', async () => {
    const analyzingBatch = {
      id: 1,
      batchId: 90,
      batchNumber: 'LOT-90',
      productName: 'Paracetamol',
      productType: 'Tableta',
      quantity: '100',
      unit: 'u',
      status: QualityStatus.ANALYZING,
      assignedTo: 5,
    };

    batchReferenceRepoMock.findOne.mockResolvedValue(analyzingBatch);
    batchReferenceRepoMock.save.mockResolvedValue({
      ...analyzingBatch,
      status: QualityStatus.REJECTED,
    });
    qualityAnalysisRepoMock.create.mockReturnValue({ id: 10 });
    qualityAnalysisRepoMock.save.mockResolvedValue({ id: 10 });
    logsServiceMock.createLog.mockResolvedValue(undefined);
    natsClientMock.emit.mockReturnValue(of({ ok: true }));

    const result = await controller.analyzeBatch({
      batchReferenceId: 1,
      analystId: 5,
      decision: QualityDecision.REJECTED,
      comments: 'Lote fuera de especificacion',
    } as any);

    expect(result).toEqual(
      expect.objectContaining({
        statusCode: 200,
      }),
    );
    expect(natsClientMock.emit).toHaveBeenCalledWith(
      'production.batches.reject.receive',
      expect.objectContaining({
        batchNumber: 'LOT-90',
      }),
    );
  });

  // Valida validación de estado previo antes de analizar
  it('analyzeBatch throws ValidationFailedException when status is not ANALYZING', async () => {
    batchReferenceRepoMock.findOne.mockResolvedValue({
      id: 2,
      status: QualityStatus.PENDING,
    });

    await expect(
      controller.analyzeBatch({
        batchReferenceId: 2,
        analystId: 8,
        decision: QualityDecision.APPROVED,
      } as any),
    ).rejects.toBeInstanceOf(ValidationFailedException);
  });
});
