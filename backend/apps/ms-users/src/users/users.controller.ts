import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { UsersCreateClientDto } from './dto/create-client.dto';
import { UsersCreateEmployeeDto } from './dto/create-employee.dto';
import { UsersUpdateProfileDto } from './dto/update-profile.dto';
import {
  UsersService,
  type GetProfilePayload,
  type ListUsersPayload,
  type UpdateProfilePayload,
} from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @MessagePattern('users.create.employee')
  createEmployee(
    @Payload() payload: UsersCreateEmployeeDto,
  ): Promise<Record<string, unknown>> {
    const usersService = this.usersService as {
      createEmployee: (
        data: UsersCreateEmployeeDto,
      ) => Promise<Record<string, unknown>>;
    };

    return usersService.createEmployee(payload);
  }

  @MessagePattern('users.create.client')
  createClient(
    @Payload() payload: UsersCreateClientDto,
  ): Promise<Record<string, unknown>> {
    const usersService = this.usersService as {
      createClient: (
        data: UsersCreateClientDto,
      ) => Promise<Record<string, unknown>>;
    };

    return usersService.createClient(payload);
  }

  @MessagePattern('users.get.profile')
  getProfile(
    @Payload() payload: GetProfilePayload,
  ): Promise<Record<string, unknown>> {
    return this.usersService.getProfile(payload);
  }

  @MessagePattern('users.update.profile')
  updateProfile(
    @Payload() payload: UsersUpdateProfileDto & UpdateProfilePayload,
  ): Promise<Record<string, unknown>> {
    return this.usersService.updateProfile(payload);
  }

  @MessagePattern('users.list')
  listUsers(
    @Payload() payload: ListUsersPayload,
  ): Promise<Record<string, unknown>> {
    return this.usersService.listUsers(payload);
  }
}
