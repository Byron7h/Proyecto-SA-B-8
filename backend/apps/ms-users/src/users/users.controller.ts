import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { GetProfileDto } from './dto/get-profile.dto';
import { ListUsersDto } from './dto/list-users.dto';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @MessagePattern('users.get.profile')
  getProfile(
    @Payload() payload: GetProfileDto,
  ): Promise<Record<string, unknown>> {
    return this.usersService.getProfile(payload);
  }

  @MessagePattern('users.list')
  listUsers(
    @Payload() payload: ListUsersDto,
  ): Promise<Record<string, unknown>> {
    return this.usersService.listUsers(payload);
  }
}
