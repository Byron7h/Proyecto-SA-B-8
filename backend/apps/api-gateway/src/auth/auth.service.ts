import { HttpException, Inject, Injectable, HttpStatus } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { MS_USERS_SERVICE } from '../config/services';
import type { CurrentUser } from './interfaces/current-user.interface';
import type { RequestMeta } from '../common/utils/request-meta.util';
import { mapRpcError } from '../common/utils/rpc-error.util';

type AuthServiceResponse = {
  statusCode: number;
  message: string;
  data?: Record<string, unknown>;
};

type ValidateTokenData = {
  valid: boolean;
  user: CurrentUser;
  token: string;
};

type ValidateTokenResponse = {
  statusCode: number;
  message: string;
  data: ValidateTokenData;
};

@Injectable()
export class AuthService {
  constructor(
    @Inject(MS_USERS_SERVICE)
    private readonly msUsersClient: ClientProxy,
  ) {}

  async login(
    payload: object,
    requestMeta: RequestMeta,
  ): Promise<AuthServiceResponse> {
    return this.forward<AuthServiceResponse>('users.auth.login', {
      ...payload,
      requestMeta,
    });
  }

  async validateToken(
    token: string,
    requestMeta: RequestMeta,
  ): Promise<ValidateTokenResponse> {
    const response = await this.forward<ValidateTokenResponse>(
      'users.auth.validate.token',
      {
        token,
        requestMeta,
      },
    );

    if (!response.data?.valid || !response.data?.user) {
      throw new HttpException('Token inválido', HttpStatus.UNAUTHORIZED);
    }

    return response;
  }

  private async forward<T>(pattern: string, payload: object): Promise<T> {
    try {
      return await firstValueFrom(this.msUsersClient.send<T>(pattern, payload));
    } catch (error) {
      throw mapRpcError(error, 'Error al comunicarse con ms-users');
    }
  }
}
