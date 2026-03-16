/**
 * Pruebas unitarias de PlanningCommandService (ms-planning)
 *
 * 1. create — lanza RpcException cuando la fecha de vencimiento es hoy o anterior.
 *    Escenario: usuario intenta crear una orden con fecha ya vencida o del día actual.
 *
 * 2. create — crea y guarda la orden cuando la fecha es al menos mañana.
 *    Escenario: flujo normal de creación de una orden de planificación.
 *
 * 3. eliminar — lanza RpcException cuando la orden con ese id no existe en BD.
 *    Escenario: intento de eliminar una orden que ya fue borrada o id incorrecto.
 */
import { Test, TestingModule } from '@nestjs/testing';
import { RpcException } from '@nestjs/microservices';
import { getRepositoryToken } from '@nestjs/typeorm';
import { PlanningCommandService } from './services/planning-command.service';
import { Planificacion } from './domain/entities/planificacion.entity';
import { Estado } from './domain/entities/estado.entity';
import { PlanificacionLogService } from './ms-planning-log.service';

describe('PlanningCommandService', () => {
  let service: PlanningCommandService;

  const planificacionRepoMock = {
    count: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
  };
  const estadoRepoMock = { findOne: jest.fn() };
  const logServiceMock = { registrar: jest.fn() };
  const produccionClientMock = { send: jest.fn(), emit: jest.fn() };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PlanningCommandService,
        {
          provide: getRepositoryToken(Planificacion),
          useValue: planificacionRepoMock,
        },
        { provide: getRepositoryToken(Estado), useValue: estadoRepoMock },
        { provide: PlanificacionLogService, useValue: logServiceMock },
        { provide: 'PRODUCCION_SERVICE', useValue: produccionClientMock },
      ],
    }).compile();

    service = module.get<PlanningCommandService>(PlanningCommandService);
    jest.clearAllMocks();
  });

  it('create: lanza RpcException cuando la fecha de vencimiento es hoy', async () => {
    const hoy = new Date();
    const fechaHoy = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;

    const dto = {
      fecha_vencimiento: fechaHoy,
      descripcion: 'Orden de prueba',
      producto: 'Aspirina 500mg',
      cantidad: 100,
    };

    await expect(service.create(dto as any, 1)).rejects.toBeInstanceOf(
      RpcException,
    );
  });

  it('create: crea y persiste la orden cuando la fecha de vencimiento es futura', async () => {
    const manana = new Date();
    manana.setDate(manana.getDate() + 2); // +2 días para evitar bordes de medianoche
    const fechaFutura = `${manana.getFullYear()}-${String(manana.getMonth() + 1).padStart(2, '0')}-${String(manana.getDate()).padStart(2, '0')}`;

    const estadoMock = { id: 1, estado: 'creada' };
    const ordenMock = { id: 10, numero_orden: 'PLN-1-2026', estado: estadoMock };

    estadoRepoMock.findOne.mockResolvedValue(estadoMock);
    planificacionRepoMock.count.mockResolvedValue(0);
    planificacionRepoMock.create.mockReturnValue(ordenMock);
    planificacionRepoMock.save.mockResolvedValue(ordenMock);
    logServiceMock.registrar.mockResolvedValue(undefined);

    const dto = {
      fecha_vencimiento: fechaFutura,
      descripcion: 'Orden de producción de aspirinas',
      producto: 'Aspirina 500mg',
      cantidad: 200,
    };

    const resultado = await service.create(dto as any, 1);

    expect(planificacionRepoMock.save).toHaveBeenCalledTimes(1);
    expect(resultado).toEqual(ordenMock);
  });

  it('eliminar: lanza RpcException cuando la orden no existe en BD', async () => {
    planificacionRepoMock.findOne.mockResolvedValue(null); // orden no encontrada

    await expect(service.eliminar(999, 1)).rejects.toBeInstanceOf(RpcException);
  });
});
