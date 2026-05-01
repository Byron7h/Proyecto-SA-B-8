/**
 * Pruebas unitarias de UsersService (ms-users)
 *
 * 1. createEmployee — lanza ValidationFailedException cuando el correo ya está registrado.
 *    Escenario: el admin intenta crear un empleado con un email que ya usa otro usuario.
 *
 * 2. createEmployee — lanza ValidationFailedException cuando el rol indicado no existe en BD.
 *    Escenario: el roleId enviado por el frontend no corresponde a ningún rol activo.
 *
 * 3. getProfile — lanza ResourceNotFoundException cuando el usuario no existe en BD.
 *    Escenario: el token JWT tiene un userId válido pero el usuario fue desactivado/borrado.
 */
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UsersService } from './users/users.service';
import { UserEntity } from './users/entities/user.entity';
import { RoleEntity } from './users/entities/role.entity';
import { UserRoleEntity } from './users/entities/user-role.entity';
import { VerificationTokenEntity } from './auth/entities/verification-token.entity';
import { LogsService } from './log/logs.service';
import { ResourceNotFoundException } from './exceptions/resource-not-found.exception';
import { ValidationFailedException } from './exceptions/validation-failed.exception';

describe('UsersService', () => {
  let service: UsersService;

  const userRepoMock = {
    findOne: jest.fn(),
    exists: jest.fn(),   // usado por ensureEmailAvailable y ensureUsernameAvailable
    save: jest.fn(),
    create: jest.fn(),
    createQueryBuilder: jest.fn(),
    count: jest.fn(),
  };
  const roleRepoMock = { findOne: jest.fn() };
  const userRoleRepoMock = { save: jest.fn(), create: jest.fn() };
  const verificationTokenRepoMock = {
    save: jest.fn(),
    create: jest.fn(),
    delete: jest.fn(),
    findOne: jest.fn(),
  };
  const logsServiceMock = { createLog: jest.fn() };
  const notificationsClientMock = { sendEmail: jest.fn(), emit: jest.fn() };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getRepositoryToken(UserEntity), useValue: userRepoMock },
        { provide: getRepositoryToken(RoleEntity), useValue: roleRepoMock },
        {
          provide: getRepositoryToken(UserRoleEntity),
          useValue: userRoleRepoMock,
        },
        {
          provide: getRepositoryToken(VerificationTokenEntity),
          useValue: verificationTokenRepoMock,
        },
        { provide: LogsService, useValue: logsServiceMock },
        {
          provide: 'MS_NOTIFICATIONS_CLIENT',
          useValue: notificationsClientMock,
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
    jest.clearAllMocks();
  });

  it('createEmployee: lanza ValidationFailedException cuando el correo ya está registrado en BD', async () => {
    // exists devuelve true → el email ya está ocupado
    userRepoMock.exists.mockResolvedValue(true);

    await expect(
      service.createEmployee({
        email: 'ocupado@empresa.com',
        firstName: 'Ana',
        lastName: 'García',
        roleId: 1,
        dpi: '1234567890101',
        phone: '5555-5555',
        address: 'Calle 1, Ciudad',
      } as any),
    ).rejects.toBeInstanceOf(ValidationFailedException);
  });

  it('createEmployee: lanza ValidationFailedException cuando el roleId no corresponde a ningún rol', async () => {
    userRepoMock.exists.mockResolvedValue(false); // email libre
    roleRepoMock.findOne.mockResolvedValue(null);  // rol inexistente

    await expect(
      service.createEmployee({
        email: 'nuevo@empresa.com',
        firstName: 'Pedro',
        lastName: 'López',
        roleId: 9999,
        dpi: '9876543210101',
        phone: '4444-4444',
        address: 'Calle 2, Ciudad',
      } as any),
    ).rejects.toBeInstanceOf(ValidationFailedException);
  });

  it('getProfile: lanza ResourceNotFoundException cuando el userId no existe en BD', async () => {
    // getUserWithRoleOrFail llama findOne internamente; null dispara rpcError 404
    userRepoMock.findOne.mockResolvedValue(null);

    await expect(
      service.getProfile({ userId: 9999 } as any),
    ).rejects.toBeInstanceOf(ResourceNotFoundException);
  });
});
