import { TestingModule, Test } from '@nestjs/testing';
import { RpcException } from '@nestjs/microservices';
import { getRepositoryToken } from '@nestjs/typeorm';
import { PlanningController } from '../src/ms-planning.controller';
import { PlanningCommandService } from '../src/services/planning-command.service';
import { PlanningQueryService } from '../src/services/planning-query.service';
import { PlanificacionLogService } from '../src/ms-planning-log.service';
import { Planificacion } from '../src/domain/entities/planificacion.entity';
import { Estado } from '../src/domain/entities/estado.entity';
import { LogPlanificacion } from '../src/domain/entities/log_planificacion.entity';

/**
 * MS Planning - Integración Controlador + Servicio (mocks de repositorio)
 * Evalúa: creación de orden, envío a producción, errores en consultas
 */
describe('PlanningController integration', () => {
  let controller: PlanningController;

  const planificacionRepoMock = {
    count: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const estadoRepoMock = {
    findOne: jest.fn(),
  };

  const logRepoMock = {
    createQueryBuilder: jest.fn(),
  };

  const logServiceMock = {
    registrar: jest.fn(),
  };

  const produccionClientMock = {
    emit: jest.fn(),
  };

  beforeEach(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      controllers: [PlanningController],
      providers: [
        PlanningCommandService,
        PlanningQueryService,
        {
          provide: getRepositoryToken(Planificacion),
          useValue: planificacionRepoMock,
        },
        {
          provide: getRepositoryToken(Estado),
          useValue: estadoRepoMock,
        },
        {
          provide: getRepositoryToken(LogPlanificacion),
          useValue: logRepoMock,
        },
        {
          provide: PlanificacionLogService,
          useValue: logServiceMock,
        },
        {
          provide: 'PRODUCCION_SERVICE',
          useValue: produccionClientMock,
        },
      ],
    }).compile();

    controller = moduleRef.get<PlanningController>(PlanningController);
    jest.clearAllMocks();
  });

  // Valida flujo controlador→servicio de creación de orden
  it('create creates a planning order and persists it', async () => {
    const estadoCreada = { id: 1, estado: 'creada' };
    const savedOrder = {
      id: 10,
      numero_orden: 'PLN-1-2026',
      descripcion: 'Orden nueva',
      producto: 'Jarabe',
      cantidad: 50,
      fecha_vencimiento: '2030-01-15',
      estado: estadoCreada,
    };

    estadoRepoMock.findOne.mockResolvedValue(estadoCreada);
    planificacionRepoMock.count.mockResolvedValue(0);
    planificacionRepoMock.create.mockReturnValue(savedOrder);
    planificacionRepoMock.save.mockResolvedValue(savedOrder);
    logServiceMock.registrar.mockResolvedValue(undefined);

    const result = await controller.create({
      dto: {
        descripcion: 'Orden nueva',
        producto: 'Jarabe',
        cantidad: 50,
        fecha_vencimiento: '2030-01-15',
      } as any,
      userId: 5,
    });

    expect(result).toEqual(savedOrder);
    expect(planificacionRepoMock.save).toHaveBeenCalledTimes(1);
    expect(logServiceMock.registrar).toHaveBeenCalledTimes(1);
  });

  // Valida cambio de estado y emisión de evento hacia ms-production
  it('enviarProduccion updates status and emits integration event', async () => {
    const estadoCreada = { id: 1, estado: 'creada' };
    const estadoParaProducir = { id: 2, estado: 'para_producir' };
    const order = {
      id: 20,
      numero_orden: 'PLN-20-2026',
      descripcion: 'Orden para producir',
      producto: 'Tabletas',
      cantidad: 200,
      fecha_vencimiento: new Date('2030-02-10T00:00:00.000Z'),
      estado: estadoCreada,
    };

    planificacionRepoMock.findOne.mockResolvedValue(order);
    estadoRepoMock.findOne.mockResolvedValue(estadoParaProducir);
    planificacionRepoMock.save.mockResolvedValue({
      ...order,
      estado: estadoParaProducir,
    });
    logServiceMock.registrar.mockResolvedValue(undefined);

    await controller.enviarProduccion({ id: 20, userId: 9 });

    expect(produccionClientMock.emit).toHaveBeenCalledWith(
      'orden_enviada_a_produccion',
      expect.objectContaining({
        noOrden: 'PLN-20-2026',
        productoAProducir: 'Tabletas',
      }),
    );
  });

  // Valida manejo de error cuando recurso no existe
  it('obtenerPorId throws RpcException when order does not exist', async () => {
    planificacionRepoMock.findOne.mockResolvedValue(null);

    await expect(controller.obtenerPorId({ id: 999 })).rejects.toBeInstanceOf(
      RpcException,
    );
  });
});
