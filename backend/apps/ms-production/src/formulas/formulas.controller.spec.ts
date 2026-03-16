/**
 * Pruebas unitarias de FormulasService (ms-production)
 *
 * 1. create — lanza ConflictException cuando ya existe una fórmula con la misma sigla.
 *    Escenario: el supervisor intenta registrar una fórmula con una sigla que ya está en uso.
 *
 * 2. findOne — lanza NotFoundException cuando el id solicitado no existe en BD.
 *    Escenario: el Gateway pide una fórmula con un id que fue borrado o es incorrecto.
 *
 * 3. remove — cambia el estado a "Inactiva" en lugar de borrar el registro (soft-delete).
 *    Escenario: regla de negocio — las fórmulas nunca se eliminan físicamente para
 *    mantener trazabilidad de los lotes de producción históricos.
 */
import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { FormulasService } from './formulas.service';
import { Formula } from './entities/formula.entity';
import { LogsService } from '../log/logs.service';

describe('FormulasService', () => {
  let service: FormulasService;

  const formulaRepositoryMock = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
  };
  const logsServiceMock = { registrar: jest.fn() };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FormulasService,
        {
          provide: getRepositoryToken(Formula),
          useValue: formulaRepositoryMock,
        },
        { provide: LogsService, useValue: logsServiceMock },
      ],
    }).compile();

    service = module.get<FormulasService>(FormulasService);
    jest.clearAllMocks();
  });

  it('create: lanza ConflictException cuando ya existe una fórmula con la misma sigla', async () => {
    formulaRepositoryMock.findOne.mockResolvedValue({
      id: 1,
      sigla: 'ASP-500',
      nombre: 'Aspirina 500mg',
    }); // sigla ocupada

    await expect(
      service.create({ sigla: 'ASP-500', nombre: 'Aspirina Nueva' } as any),
    ).rejects.toThrow(ConflictException);
  });

  it('findOne: lanza NotFoundException cuando el id no existe en BD', async () => {
    formulaRepositoryMock.findOne.mockResolvedValue(null); // no encontrada

    await expect(service.findOne(9999)).rejects.toThrow(NotFoundException);
  });

  it('remove: cambia el estado a "Inactiva" sin borrar el registro de BD', async () => {
    const formulaMock = { id: 3, nombre: 'Ibuprofeno 200mg', estado: 'Activa' };
    // findOne llamado dos veces: una por findOne interno y otra por remove->findOne
    formulaRepositoryMock.findOne.mockResolvedValue(formulaMock);
    formulaRepositoryMock.save.mockImplementation((obj) =>
      Promise.resolve(obj),
    );
    logsServiceMock.registrar.mockResolvedValue(undefined);

    await service.remove(3);

    // El registro se modifica en BD, no se borra
    expect(formulaRepositoryMock.save).toHaveBeenCalledTimes(1);
    expect(formulaMock.estado).toBe('Inactiva');
  });
});
