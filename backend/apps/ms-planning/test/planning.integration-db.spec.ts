import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { newDb } from 'pg-mem';
import { PlanningController } from '../src/ms-planning.controller';
import { PlanningCommandService } from '../src/services/planning-command.service';
import { PlanningQueryService } from '../src/services/planning-query.service';
import { PlanificacionLogService } from '../src/ms-planning-log.service';
import { Planificacion } from '../src/domain/entities/planificacion.entity';
import { Estado } from '../src/domain/entities/estado.entity';
import { LogPlanificacion } from '../src/domain/entities/log_planificacion.entity';
import { ESTADOS } from '../src/domain/constants/estados.constants';

/**
 * MS Planning - Integración con Base de Datos Real (pg-mem)
 * Evalúa: Controlador + Servicio + Repositorio + BD (persist real)
 */
describe('Planning integration DB', () => {
  let moduleRef: TestingModule;
  let controller: PlanningController;
  let dataSource: DataSource;
  let planificacionRepository: Repository<Planificacion>;
  let estadoRepository: Repository<Estado>;

  const produccionClientMock = {
    emit: jest.fn(),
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
      entities: [Planificacion, Estado, LogPlanificacion],
      synchronize: true,
    });

    await dataSource.initialize();

    planificacionRepository = dataSource.getRepository(Planificacion);
    estadoRepository = dataSource.getRepository(Estado);

    await estadoRepository.save([
      { estado: ESTADOS.CREADA },
      { estado: ESTADOS.MODIFICANDO },
      { estado: ESTADOS.PARA_PRODUCIR },
      { estado: ESTADOS.ELIMINADA },
      { estado: ESTADOS.CADUCADA },
    ]);

    moduleRef = await Test.createTestingModule({
      controllers: [PlanningController],
      providers: [
        PlanningCommandService,
        PlanningQueryService,
        PlanificacionLogService,
        {
          provide: getRepositoryToken(Planificacion),
          useValue: planificacionRepository,
        },
        {
          provide: getRepositoryToken(Estado),
          useValue: estadoRepository,
        },
        {
          provide: getRepositoryToken(LogPlanificacion),
          useValue: dataSource.getRepository(LogPlanificacion),
        },
        {
          provide: 'PRODUCCION_SERVICE',
          useValue: produccionClientMock,
        },
      ],
    }).compile();

    controller = moduleRef.get<PlanningController>(PlanningController);
    produccionClientMock.emit.mockReset();
  });

  afterEach(async () => {
    if (moduleRef) {
      await moduleRef.close();
    }
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
  });

  // Valida creación y persistencia real en BD de orden
  it('crea orden y la persiste en BD', async () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 2);

    const created = await controller.create({
      dto: {
        descripcion: 'Orden con DB',
        producto: 'Jarabe infantil',
        cantidad: 25,
        fecha_vencimiento: tomorrow.toISOString(),
      } as any,
      userId: 10,
    });

    expect(created.id).toBeDefined();

    const persisted = await planificacionRepository.findOne({
      where: { id: created.id },
      relations: ['estado'],
    });

    expect(persisted).not.toBeNull();
    expect(persisted?.estado.estado).toBe(ESTADOS.CREADA);
  });

  // Valida cambio de estado persistido y evento emitido
  it('envia a produccion, guarda nuevo estado y emite evento', async () => {
    const estadoCreada = await estadoRepository.findOneByOrFail({
      estado: ESTADOS.CREADA,
    });

    const order = await planificacionRepository.save({
      numero_orden: 'PLN-100-2026',
      descripcion: 'Orden para produccion',
      producto: 'Capsulas',
      cantidad: 40,
      creado_por: 9,
      fecha_vencimiento: new Date('2030-03-01T00:00:00.000Z'),
      estado: estadoCreada,
    });

    await controller.enviarProduccion({ id: order.id, userId: 9 });

    const updated = await planificacionRepository.findOne({
      where: { id: order.id },
      relations: ['estado'],
    });

    expect(updated?.estado.estado).toBe(ESTADOS.PARA_PRODUCIR);
    expect(produccionClientMock.emit).toHaveBeenCalledWith(
      'orden_enviada_a_produccion',
      expect.objectContaining({
        noOrden: 'PLN-100-2026',
      }),
    );
  });
});
