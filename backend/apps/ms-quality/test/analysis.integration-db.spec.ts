import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { of } from 'rxjs';
import { newDb } from 'pg-mem';
import { AnalysisController } from '../src/analysis/analysis.controller';
import { AnalysisService } from '../src/analysis/analysis.service';
import { LogsService } from '../src/log/logs.service';
import { BatchReferenceEntity } from '../src/entities/batch-reference.entity';
import { QualityAnalysisEntity } from '../src/entities/quality-analysis.entity';
import { QualityActivityLogEntity } from '../src/entities/quality-activity-log.entity';
import {
  QualityDecision,
  QualityStatus,
} from '../src/constants/quality-status.constants';

/**
 * MS Quality Analysis - Integración con Base de Datos Real (pg-mem)
 * Evalúa: Controlador + Servicio + Repositorio + BD (persist real)
 */
describe('Analysis integration DB', () => {
  let moduleRef: TestingModule;
  let controller: AnalysisController;
  let dataSource: DataSource;
  let batchReferenceRepository: Repository<BatchReferenceEntity>;
  let qualityAnalysisRepository: Repository<QualityAnalysisEntity>;
  let qualityLogRepository: Repository<QualityActivityLogEntity>;

  const natsClientMock = {
    emit: jest.fn().mockReturnValue(of({ ok: true })),
  };

  beforeEach(async () => {
    const db = newDb({ autoCreateForeignKeyIndices: true });
    db.public.registerFunction({
      name: 'current_database',
      implementation: () => 'test',
    });
    db.public.registerFunction({
      name: 'version',
      implementation: () => 'PostgreSQL 16.0',
    });

    dataSource = await db.adapters.createTypeormDataSource({
      type: 'postgres',
      entities: [
        BatchReferenceEntity,
        QualityAnalysisEntity,
        QualityActivityLogEntity,
      ],
      synchronize: true,
    });

    await dataSource.initialize();

    batchReferenceRepository = dataSource.getRepository(BatchReferenceEntity);
    qualityAnalysisRepository = dataSource.getRepository(QualityAnalysisEntity);
    qualityLogRepository = dataSource.getRepository(QualityActivityLogEntity);

    moduleRef = await Test.createTestingModule({
      controllers: [AnalysisController],
      providers: [
        AnalysisService,
        LogsService,
        {
          provide: getRepositoryToken(BatchReferenceEntity),
          useValue: batchReferenceRepository,
        },
        {
          provide: getRepositoryToken(QualityAnalysisEntity),
          useValue: qualityAnalysisRepository,
        },
        {
          provide: getRepositoryToken(QualityActivityLogEntity),
          useValue: qualityLogRepository,
        },
        {
          provide: 'QUALITY_NATS_CLIENT',
          useValue: natsClientMock,
        },
      ],
    }).compile();

    controller = moduleRef.get<AnalysisController>(AnalysisController);
    natsClientMock.emit.mockClear();
  });

  afterEach(async () => {
    if (moduleRef) {
      await moduleRef.close();
    }
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
  });

  // Valida análisis, persistencia de resultado y logs en BD
  it('analiza un lote con rechazo y persiste analisis/log en BD', async () => {
    const batch = await batchReferenceRepository.save({
      batchId: 300,
      batchNumber: 'B-300',
      productName: 'Antibiotico',
      productType: 'Capsula',
      quantity: 90,
      unit: 'u',
      status: QualityStatus.ANALYZING,
      assignedTo: 44,
    });

    const response = await controller.analyzeBatch({
      batchReferenceId: batch.id,
      analystId: 44,
      decision: QualityDecision.REJECTED,
      comments: 'No cumple estandar microbiologico',
    } as any);

    expect(response).toEqual(
      expect.objectContaining({
        statusCode: 200,
      }),
    );

    const persistedBatch = await batchReferenceRepository.findOneByOrFail({
      id: batch.id,
    });
    expect(persistedBatch.status).toBe(QualityStatus.REJECTED);

    const analysisRows = await qualityAnalysisRepository.find();
    expect(analysisRows.length).toBe(1);

    const logs = await qualityLogRepository.find();
    expect(logs.length).toBe(1);

    expect(natsClientMock.emit).toHaveBeenCalledWith(
      'production.batches.reject.receive',
      expect.objectContaining({
        batchNumber: 'B-300',
      }),
    );
  });
});
