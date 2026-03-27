import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { FormulasController } from '../src/formulas/formulas.controller';
import { FormulasService } from '../src/formulas/formulas.service';
import { Formula } from '../src/formulas/entities/formula.entity';
import { LogsService } from '../src/log/logs.service';

/**
 * MS Production Formulas - Integración Controlador + Servicio (mocks de repositorio)
 * Evalúa: creación de fórmula, soft-delete, logs de auditoría
 */
describe('FormulasController integration', () => {
  let controller: FormulasController;

  const formulaRepositoryMock = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
  };

  const logsServiceMock = {
    registrar: jest.fn(),
  };

  beforeEach(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      controllers: [FormulasController],
      providers: [
        FormulasService,
        {
          provide: getRepositoryToken(Formula),
          useValue: formulaRepositoryMock,
        },
        {
          provide: LogsService,
          useValue: logsServiceMock,
        },
      ],
    }).compile();

    controller = moduleRef.get<FormulasController>(FormulasController);
    jest.clearAllMocks();
  });

  // Valida creación de fórmula activa y registro de log
  it('create persists a new active formula', async () => {
    formulaRepositoryMock.findOne.mockResolvedValue(null);
    formulaRepositoryMock.create.mockImplementation((data) => ({
      id: 1,
      ...data,
    }));
    formulaRepositoryMock.save.mockImplementation(async (data) => data);
    logsServiceMock.registrar.mockResolvedValue(undefined);

    const result = await controller.create({
      nombre: 'Formula A',
      sigla: 'FOR-A',
      descripcion: 'Formula de integracion',
      estado: 'Activa',
    } as any);

    expect(result.estado).toBe('Activa');
    expect(formulaRepositoryMock.save).toHaveBeenCalledTimes(1);
    expect(logsServiceMock.registrar).toHaveBeenCalledTimes(1);
  });

  // Valida soft-delete (no borra, solo cambia estado)
  it('remove applies soft delete by setting Inactiva', async () => {
    const formula = {
      id: 2,
      nombre: 'Formula B',
      sigla: 'FOR-B',
      estado: 'Activa',
    };

    formulaRepositoryMock.findOne.mockResolvedValue(formula);
    formulaRepositoryMock.save.mockImplementation(async (data) => data);
    logsServiceMock.registrar.mockResolvedValue(undefined);

    const result = await controller.remove({ id: 2 });

    expect(formula.estado).toBe('Inactiva');
    expect(result).toEqual(
      expect.objectContaining({
        message: expect.stringContaining('desactivada correctamente'),
      }),
    );
  });
});
