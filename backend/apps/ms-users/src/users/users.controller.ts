import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { UsersCreateClientDto } from './dto/create-client.dto';
import { UsersCreateEmployeeDto } from './dto/create-employee.dto';
import { UsersDeactivateUserDto } from './dto/deactivate-user.dto';
import { UsersReactivateUserDto } from './dto/reactivate-user.dto';
import { UsersUpdateProfileDto } from './dto/update-profile.dto';
import {
  type DeactivateUserPayload,
  UsersService,
  type GetProfilePayload,
  type ListUsersPayload,
  type ReactivateUserPayload,
  type UpdateProfilePayload,
} from './users.service';

@Controller('users')
/**
 * Controlador de gestión de usuarios del microservicio.
 * Maneja creación, perfil, actualización, desactivación/reactivación y listados.
 */
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @MessagePattern('users.create.employee')
  createEmployee(@Payload() payload: UsersCreateEmployeeDto) {
    const usersService = this.usersService as {
      createEmployee: (
        data: UsersCreateEmployeeDto,
      ) => Promise<Record<string, unknown>>;
    };

    return usersService.createEmployee(payload);
  }

  @MessagePattern('users.create.client')
  createClient(@Payload() payload: UsersCreateClientDto) {
    const usersService = this.usersService as {
      createClient: (
        data: UsersCreateClientDto,
      ) => Promise<Record<string, unknown>>;
    };

    return usersService.createClient(payload);
  }

  @MessagePattern('users.get.profile')
  getProfile(@Payload() payload: GetProfilePayload) {
    return this.usersService.getProfile(payload);
  }

  @MessagePattern('users.update.profile')
  updateProfile(
    @Payload() payload: UsersUpdateProfileDto & UpdateProfilePayload,
  ) {
    return this.usersService.updateProfile(payload);
  }

  @MessagePattern('users.deactivate')
  deactivateUser(
    @Payload() payload: UsersDeactivateUserDto & DeactivateUserPayload,
  ) {
    return this.usersService.deactivateUser(payload);
  }

  @MessagePattern('users.reactivate')
  reactivateUser(
    @Payload() payload: UsersReactivateUserDto & ReactivateUserPayload,
  ) {
    return this.usersService.reactivateUser(payload);
  }

  @MessagePattern('users.list')
  listUsers(@Payload() payload: ListUsersPayload) {
    return this.usersService.listUsers(payload);
  }

  @MessagePattern('users.roles.list')
  listRoles() {
    return this.usersService.listRoles();
  }
}
