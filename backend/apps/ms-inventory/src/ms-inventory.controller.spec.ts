/**
 * Pruebas unitarias de InventarioService (ms-inventory)
 *
 * 1. trasladar — lanza NotFoundException si el estado "Disponible" no existe en BD.
 *    Escenario: la tabla de estados de inventario está vacía o mal configurada.
 *
 * 2. trasladar — acumula la cantidad cuando el mismo número de lote ya está registrado.
 *    Escenario: ms-quality libera el mismo lote dos veces (split por partes).
 *
 * 3. obtenerLotes — retorna la lista que devuelve el repositorio.
 *    Escenario: consulta de stock disponible sin filtros adicionales.
 */
import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { InventarioService } from './services/inventario.service';
import { Inventario } from './domain/entitites/inventario.entity';
import { EstadoInventario } from './domain/entitites/estadoInventario.entity';
import { TipoProducto } from './domain/entitites/tipoProducto.entity';
import { LogsService } from './services/logs.service';

describe('InventarioService', () => {
  let service: InventarioService;

  const queryBuilderMock = {
    leftJoinAndSelect: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    getMany: jest.fn(),
  };

  const inventarioRepoMock = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    createQueryBuilder: jest.fn().mockReturnValue(queryBuilderMock),
  };
  const estadoRepoMock = { findOne: jest.fn() };
  const tipoProductoRepoMock = { findOne: jest.fn() };
  const logsServiceMock = { registrar: jest.fn() };
  const notificationsClientMock = { send: jest.fn(), emit: jest.fn() };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InventarioService,
        { provide: getRepositoryToken(Inventario), useValue: inventarioRepoMock },
        { provide: getRepositoryToken(EstadoInventario), useValue: estadoRepoMock },
        { provide: getRepositoryToken(TipoProducto), useValue: tipoProductoRepoMock },
        { provide: LogsService, useValue: logsServiceMock },
        { provide: 'NOTIFICATIONS_SERVICE', useValue: notificationsClientMock },
      ],
    }).compile();

    service = module.get<InventarioService>(InventarioService);

    // Limpiar solo los mocks de las llamadas previas (no createQueryBuilder)
    inventarioRepoMock.findOne.mockClear();
    inventarioRepoMock.create.mockClear();
    inventarioRepoMock.save.mockClear();
    inventarioRepoMock.find.mockClear();
    estadoRepoMock.findOne.mockClear();
    tipoProductoRepoMock.findOne.mockClear();
    logsServiceMock.registrar.mockClear();

    // Configurar query builder
    queryBuilderMock.leftJoinAndSelect.mockReturnThis();
    queryBuilderMock.where.mockReturnThis();
    queryBuilderMock.andWhere.mockReturnThis();
    queryBuilderMock.orderBy.mockReturnThis();
    inventarioRepoMock.createQueryBuilder.mockReturnValue(queryBuilderMock);
  });

  it('trasladar: lanza NotFoundException cuando el estado "Disponible" no existe en BD', async () => {
    estadoRepoMock.findOne.mockResolvedValue(null);

    await expect(
      service.trasladar({
        nombreProducto: 'Amoxicilina 500mg',
        tipoProducto: 'Capsula',
        cantidad: 200,
        unidad: 'capsulas',
        numeroLote: 'MED-2027-001',
        fechaVencimiento: '2027-06-30',
        usuarioId: 1,
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('trasladar: suma la cantidad al lote existente cuando el mismo numeroLote ya está registrado', async () => {
    const estadoDisponible = { id: 1, estado: 'Disponible' };
    const loteExistente = { id: 5, numero_lote: 'MED-2027-002', cantidad: 150 };

    estadoRepoMock.findOne.mockResolvedValue(estadoDisponible);
    inventarioRepoMock.findOne.mockResolvedValue(loteExistente);
    inventarioRepoMock.save.mockImplementation((obj) => Promise.resolve(obj));
    logsServiceMock.registrar.mockResolvedValue(undefined);

    await service.trasladar({
      nombreProducto: 'Ibuprofeno 400mg',
      tipoProducto: 'Tableta',
      cantidad: 100,
      unidad: 'tabletas',
      numeroLote: 'MED-2027-002',
      fechaVencimiento: '2027-12-31',
      usuarioId: 1,
    });

    // 150 originales + 100 nuevos = 250
    expect(loteExistente.cantidad).toBe(250);
    expect(inventarioRepoMock.save).toHaveBeenCalledTimes(1);
  });

  it('obtenerLotes: retorna los lotes que devuelve el repositorio', async () => {
    const lotesEsperados = [
      {
        id: 1,
        numero_lote: 'MED-2027-001',
        nombre_producto: 'Amoxicilina 500mg',
        estado: { estado: 'Disponible' },
      },
      {
        id: 2,
        numero_lote: 'MED-2027-002',
        nombre_producto: 'Ibuprofeno 400mg',
        estado: { estado: 'Disponible' },
      },
    ];
    // El servicio usa createQueryBuilder, no find
    queryBuilderMock.getMany.mockResolvedValue(lotesEsperados);

    const resultado = await service.obtenerLotes();

    expect(inventarioRepoMock.createQueryBuilder).toHaveBeenCalled();
    expect(queryBuilderMock.where).toHaveBeenCalled();
    expect(queryBuilderMock.orderBy).toHaveBeenCalled();
    expect(resultado).toEqual(lotesEsperados);
  });
});