import { Inject, Injectable } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { mapRpcError } from '../common/utils/rpc-error.util';
import { MS_USERS_SERVICE } from '../config/services';
import type { RequestMeta } from '../common/utils/request-meta.util';

@Injectable()
export class UsersService {
  constructor(
    @Inject(MS_USERS_SERVICE)
    private readonly msUsersClient: ClientProxy,
  ) {}

  createEmployee(payload: object, requestMeta: RequestMeta) {
    return this.forward('users.create.employee', {
      ...payload,
      requestMeta,
    });
  }

  createClient(payload: object, requestMeta: RequestMeta) {
    return this.forward('users.create.client', {
      ...payload,
      requestMeta,
    });
  }

  private async forward(pattern: string, payload: object) {
    try {
      return await firstValueFrom(
        this.msUsersClient.send<Record<string, unknown>>(pattern, payload),
      );
    } catch (error) {
      throw mapRpcError(error, 'Error al comunicarse con ms-users');
    }
  }
}
