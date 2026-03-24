import { HttpException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { of, throwError } from 'rxjs';
import { AuthGuard } from '../src/auth/guards/auth.guard';
import { RolesGuard } from '../src/auth/guards/roles.guard';
import {
  MS_PLANNING_SERVICE,
  MS_USERS_SERVICE,
} from '../src/config/services';
import { PlanningController } from '../src/planning/planning.controller';

/**
 * API Gateway Planning Controller - Integración Controlador + Servicio
 * Evalúa: reenviamiento de patrones/payload a ms-planning y mapeo de errores RPC a HTTP
 */
describe('PlanningController integration', () => {
  let controller: PlanningController;

  const msPlanningClientMock = {
    send: jest.fn(),
  };

  beforeEach(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      controllers: [PlanningController],
      providers: [
        {
          provide: MS_PLANNING_SERVICE,
          useValue: msPlanningClientMock,
        },
        {
          provide: MS_USERS_SERVICE,
          useValue: { send: jest.fn() },
        },
        {
          provide: AuthGuard,
          useValue: { canActivate: () => true },
        },
        {
          provide: RolesGuard,
          useValue: { canActivate: () => true },
        },
      ],
    }).compile();

    controller = moduleRef.get<PlanningController>(PlanningController);
    jest.clearAllMocks();
  });

  // Valida que controlador reenvíe correctamente el payload a ms-planning
  it('createOrder forwards payload to ms-planning and returns response', async () => {
    const expected = { statusCode: 201, id: 11 };
    msPlanningClientMock.send.mockReturnValue(of(expected));

    const result = await controller.createOrder(
      {
        descripcion: 'Orden de prueba',
        producto: 'Acetaminofen',
        cantidad: 100,
        fecha_vencimiento: '2030-01-10',
      } as any,
      { id: 77 } as any,
    );

    expect(result).toEqual(expected);
    expect(msPlanningClientMock.send).toHaveBeenCalledWith('planning.create', {
      dto: {
        descripcion: 'Orden de prueba',
        producto: 'Acetaminofen',
        cantidad: 100,
        fecha_vencimiento: '2030-01-10',
      },
      userId: 77,
    });
  });

  // Valida que errores RPC se transforman a HttpException
  it('maps rpc errors to HttpException when ms-planning fails', async () => {
    msPlanningClientMock.send.mockReturnValue(
      throwError(() => ({ statusCode: 503, message: 'ms planning down' })),
    );

    let error: unknown;

    try {
      await controller.getCreatedOrders();
    } catch (caught) {
      error = caught;
    }

    expect(error).toBeInstanceOf(HttpException);
    expect((error as HttpException).getStatus()).toBe(503);
  });
});
