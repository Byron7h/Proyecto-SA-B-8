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

  const inventarioRepoMock = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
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
    jest.clearAllMocks();
  });

  it('trasladar: lanza NotFoundException cuando el estado "Disponible" no existe en BD', async () => {
    estadoRepoMock.findOne.mockResolvedValue(null); // estado no configurado

    await expect(
      service.trasladar({
        nombreProducto: 'Azucar',
        tipoProducto: 'Materia Prima',
        cantidad: 50,
        unidad: 'kg',
        numeroLote: 'L-001',
        fechaVencimiento: '2027-01-01',
        usuarioId: 1,
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('trasladar: suma la cantidad al lote existente cuando el mismo numeroLote ya está registrado', async () => {
    const estadoDisponible = { id: 1, estado: 'Disponible' };
    const loteExistente = { id: 5, numero_lote: 'L-002', cantidad: 30 };

    estadoRepoMock.findOne.mockResolvedValue(estadoDisponible);
    inventarioRepoMock.findOne.mockResolvedValue(loteExistente);
    inventarioRepoMock.save.mockImplementation((obj) => Promise.resolve(obj));
    logsServiceMock.registrar.mockResolvedValue(undefined);

    await service.trasladar({
      nombreProducto: 'Azucar',
      tipoProducto: 'Materia Prima',
      cantidad: 20,
      unidad: 'kg',
      numeroLote: 'L-002',
      fechaVencimiento: '2027-01-01',
      usuarioId: 1,
    });

    // 30 originales + 20 nuevos = 50
    expect(loteExistente.cantidad).toBe(50);
    expect(inventarioRepoMock.save).toHaveBeenCalledTimes(1);
  });

  it('obtenerLotes: retorna los lotes que devuelve el repositorio', async () => {
    const lotesEsperados = [
      { id: 1, numero_lote: 'L-001', estado: { estado: 'Disponible' } },
    ];
    inventarioRepoMock.find.mockResolvedValue(lotesEsperados);

    const resultado = await service.obtenerLotes();

    expect(inventarioRepoMock.find).toHaveBeenCalledTimes(1);
    expect(resultado).toEqual(lotesEsperados);
  });
});