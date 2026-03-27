
// Prueba de integración para el microservicio ms-users
// Valida el flujo de creación de empleados usando una base de datos en memoria (pg-mem)
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { newDb } from 'pg-mem';
import { UsersController } from '../src/users/users.controller';
import { UsersService } from '../src/users/users.service';
import { UserEntity } from '../src/users/entities/user.entity';
import { RoleEntity } from '../src/users/entities/role.entity';
import { UserRoleEntity } from '../src/users/entities/user-role.entity';
import { VerificationTokenEntity } from '../src/auth/entities/verification-token.entity';
import { LogsService } from '../src/log/logs.service';

describe('Users integration DB', () => {
  let moduleRef: TestingModule;
  let controller: UsersController;
  let userRepository: Repository<UserEntity>;
  let roleRepository: Repository<RoleEntity>;

  beforeEach(async () => {
    // 1. Inicializa la base de datos en memoria y registra funciones requeridas por TypeORM/Postgres
    const db = newDb({ autoCreateForeignKeyIndices: true });
    db.public.registerFunction({
      name: 'version',
      implementation: () => 'PostgreSQL 16.0',
    });
    db.public.registerFunction({
      name: 'current_database',
      implementation: () => 'test',
    });

    // 2. Crea el dataSource de TypeORM usando pg-mem
    const dataSource = await db.adapters.createTypeormDataSource({
      type: 'postgres',
      entities: [UserEntity, RoleEntity, UserRoleEntity, VerificationTokenEntity],
      synchronize: true,
    });
    await dataSource.initialize();

    // 3. Obtiene los repositorios de usuario y rol
    userRepository = dataSource.getRepository(UserEntity);
    roleRepository = dataSource.getRepository(RoleEntity);

    // 4. Crea un rol de prueba necesario para la creación de empleados
    await roleRepository.save({ name: 'ADMIN', description: 'Admin', area: 'TI' });

    // 5. Configura el módulo de pruebas con los controladores, servicios y mocks necesarios
    moduleRef = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        UsersService,
        {
          provide: getRepositoryToken(UserEntity),
          useValue: userRepository,
        },
        {
          provide: getRepositoryToken(RoleEntity),
          useValue: roleRepository,
        },
        {
          provide: getRepositoryToken(UserRoleEntity),
          useValue: dataSource.getRepository(UserRoleEntity),
        },
        {
          provide: getRepositoryToken(VerificationTokenEntity),
          useValue: dataSource.getRepository(VerificationTokenEntity),
        },
        // Mock para el microservicio de notificaciones
        { provide: 'MS_NOTIFICATIONS_CLIENT', useValue: { emit: jest.fn() } },
        // Mock para el servicio de logs
        { provide: LogsService, useValue: { createLog: jest.fn() } },
      ],
    }).compile();

    // 6. Obtiene el controlador a probar
    controller = moduleRef.get<UsersController>(UsersController);
  });

  // Limpia el módulo después de cada prueba
  afterEach(async () => {
    if (moduleRef) {
      await moduleRef.close();
    }
  });

  it('crea un empleado y lo persiste en BD', async () => {
    // Datos de ejemplo para crear un empleado
    const dto = {
      firstName: 'Juan',
      lastName: 'Pérez',
      dpi: '1234567890101',
      email: 'juan.perez@example.com',
      phone: '12345678',
      address: 'Ciudad',
      roleId: 1, // ID del rol creado en el beforeEach
    };

    // Llama al controlador para crear el empleado
    const result = await controller.createEmployee(dto);

    // Verifica que la respuesta sea exitosa y tenga los campos esperados
    expect(result).toHaveProperty('statusCode', 201);
    expect(result).toHaveProperty('message');
    expect(result).toHaveProperty('data');

    // Consulta la base de datos para asegurar que el usuario fue persistido correctamente
    const user = await userRepository.findOneBy({ email: dto.email });
    expect(user).not.toBeNull();
    expect(user?.firstName).toBe(dto.firstName);
    expect(user?.lastName).toBe(dto.lastName);
    expect(user?.email).toBe(dto.email);
  });
});