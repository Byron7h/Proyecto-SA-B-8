import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import {
  LogsListLogsDto,
  UsersCreateClientDto,
  UsersCreateEmployeeDto,
  UsersDeactivateUserRequestDto,
  UsersListOptionsDto,
  UsersListUsersDto,
  UsersUpdateProfileDto,
} from './dto/users.dto';
import { AuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RequestMeta } from '../common/decorators/request-meta.decorator';
import type { RequestMeta as RequestMetaType } from '../common/utils/request-meta.util';
import { User } from '../auth/decorators/user.decorator';
import type { CurrentUser } from '../auth/interfaces/current-user.interface';
import { firstValueFrom } from 'rxjs';
import { mapRpcError } from '../common/utils/rpc-error.util';
import { MS_USERS_SERVICE } from '../config/services';
import { ROLE_NAME } from '../auth/constants/role.constants';

@Controller('users')
export class UsersController {
  constructor(
    @Inject(MS_USERS_SERVICE)
    private readonly msUsersClient: ClientProxy,
  ) {}

  @UseGuards(AuthGuard, RolesGuard)
  @Roles(ROLE_NAME.ADMIN)
  @Post('employees')
  createEmployee(
    @Body() payload: UsersCreateEmployeeDto,
    @RequestMeta() requestMeta: RequestMetaType,
  ): Promise<Record<string, unknown>> {
    return this.forward('users.create.employee', {
      ...payload,
      requestMeta,
    });
  }

  @Post('clients')
  createClient(
    @Body() payload: UsersCreateClientDto,
    @RequestMeta() requestMeta: RequestMetaType,
  ): Promise<Record<string, unknown>> {
    return this.forward('users.create.client', {
      ...payload,
      requestMeta,
    });
  }

  @UseGuards(AuthGuard, RolesGuard)
  @Get('profile')
  getProfile(@User() user: CurrentUser): Promise<Record<string, unknown>> {
    return this.forward('users.get.profile', {
      userId: user.id,
    });
  }

  @UseGuards(AuthGuard, RolesGuard)
  @Patch('profile')
  updateProfile(
    @Body() payload: UsersUpdateProfileDto,
    @User() user: CurrentUser,
    @RequestMeta() requestMeta: RequestMetaType,
  ): Promise<Record<string, unknown>> {
    return this.forward('users.update.profile', {
      userId: user.id,
      ...payload,
      requestMeta,
    });
  }

  @UseGuards(AuthGuard, RolesGuard)
  @Roles(ROLE_NAME.ADMIN)
  @Get()
  listUsers(
    @Query() query: UsersListUsersDto,
  ): Promise<Record<string, unknown>> {
    return this.forward('users.list', query as object);
  }

  @UseGuards(AuthGuard, RolesGuard)
  @Roles(ROLE_NAME.ADMIN)
  @Get('roles')
  listRoles(): Promise<Record<string, unknown>> {
    return this.forward('users.roles.list', {});
  }

  @UseGuards(AuthGuard, RolesGuard)
  @Roles(ROLE_NAME.ADMIN, ROLE_NAME.SUPERVISOR_QC)
  @Get('options')
  listOptions(
    @Query() query: UsersListOptionsDto,
  ): Promise<Record<string, unknown>> {
    return this.forward('users.options', query as object);
  }

  @UseGuards(AuthGuard, RolesGuard)
  @Roles(ROLE_NAME.ADMIN)
  @Patch(':id/deactivate')
  deactivateUser(
    @Param('id', ParseIntPipe) userId: number,
    @Body() payload: UsersDeactivateUserRequestDto,
    @User() user: CurrentUser,
    @RequestMeta() requestMeta: RequestMetaType,
  ): Promise<Record<string, unknown>> {
    return this.forward('users.deactivate', {
      userId,
      reason: payload.reason,
      performedByUserId: user.id,
      requestMeta,
    });
  }

  @UseGuards(AuthGuard, RolesGuard)
  @Roles(ROLE_NAME.ADMIN)
  @Patch(':id/reactivate')
  reactivateUser(
    @Param('id', ParseIntPipe) userId: number,
    @User() user: CurrentUser,
    @RequestMeta() requestMeta: RequestMetaType,
  ): Promise<Record<string, unknown>> {
    return this.forward('users.reactivate', {
      userId,
      performedByUserId: user.id,
      requestMeta,
    });
  }

  @UseGuards(AuthGuard, RolesGuard)
  @Roles(ROLE_NAME.ADMIN)
  @Get('logs')
  listLogs(@Query() query: LogsListLogsDto): Promise<Record<string, unknown>> {
    return this.forward('users.log.list', query as object);
  }

  private async forward(
    pattern: string,
    payload: object,
  ): Promise<Record<string, unknown>> {
    try {
      return await firstValueFrom(
        this.msUsersClient.send<Record<string, unknown>>(pattern, payload),
      );
    } catch (error) {
      throw mapRpcError(error, 'Error al comunicarse con ms-users');
    }
  }
}
