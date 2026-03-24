import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { newDb } from 'pg-mem';
import { FormulasController } from '../src/formulas/formulas.controller';
import { FormulasService } from '../src/formulas/formulas.service';
import { Formula } from '../src/formulas/entities/formula.entity';
import { LogsService } from '../src/log/logs.service';
import { Log } from '../src/log/entities/log.entity';

/**
 * MS Production Formulas - Integración con Base de Datos Real (pg-mem)
 * Evalúa: Controlador + Servicio + Repositorio + BD (persist real)
 */
describe('Formulas integration DB', () => {
  let moduleRef: TestingModule;
  let controller: FormulasController;
  let dataSource: DataSource;
  let formulaRepository: Repository<Formula>;
  let logRepository: Repository<Log>;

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
      entities: [Formula, Log],
      synchronize: true,
    });

    await dataSource.initialize();

    formulaRepository = dataSource.getRepository(Formula);
    logRepository = dataSource.getRepository(Log);

    moduleRef = await Test.createTestingModule({
      controllers: [FormulasController],
      providers: [
        FormulasService,
        LogsService,
        {
          provide: getRepositoryToken(Formula),
          useValue: formulaRepository,
        },
        {
          provide: getRepositoryToken(Log),
          useValue: logRepository,
        },
      ],
    }).compile();

    controller = moduleRef.get<FormulasController>(FormulasController);
  });

  afterEach(async () => {
    if (moduleRef) {
      await moduleRef.close();
    }
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
  });

  // Valida creación, persistencia y soft-delete real en BD
  it('persiste una formula y luego aplica soft delete en BD', async () => {
    const created = await controller.create({
      nombre: 'Formula DB',
      sigla: 'FDB-01',
      compuestos: ['A', 'B'],
    } as any);

    expect(created.id).toBeDefined();

    const persisted = await formulaRepository.findOne({
      where: { sigla: 'FDB-01' },
    });
    expect(persisted).not.toBeNull();
    expect(persisted?.estado).toBe('Activa');

    await controller.remove({ id: created.id });

    const updated = await formulaRepository.findOne({
      where: { id: created.id },
    });
    expect(updated?.estado).toBe('Inactiva');

    const logs = await logRepository.find();
    expect(logs.length).toBeGreaterThanOrEqual(2);
  });
});
