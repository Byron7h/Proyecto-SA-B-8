import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { UsersCreateClientDto, UsersCreateEmployeeDto } from './dto/users.dto';
import { UsersService } from './users.service';
import { AuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RequestMeta } from '../common/decorators/request-meta.decorator';
import type { RequestMeta as RequestMetaType } from '../common/utils/request-meta.util';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @UseGuards(AuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Post('employees')
  createEmployee(
    @Body() payload: UsersCreateEmployeeDto,
    @RequestMeta() requestMeta: RequestMetaType,
  ) {
    return this.usersService.createEmployee(payload as object, requestMeta);
  }

  @Post('clients')
  createClient(
    @Body() payload: UsersCreateClientDto,
    @RequestMeta() requestMeta: RequestMetaType,
  ) {
    return this.usersService.createClient(payload as object, requestMeta);
  }
}
