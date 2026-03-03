import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import type { Request } from 'express';
import type { AuthRequest } from '../interfaces/auth-request.interface';
import { getRequestMeta } from '../../common/utils/request-meta.util';
import { firstValueFrom } from 'rxjs';
import type { CurrentUser } from '../interfaces/current-user.interface';
import { MS_USERS_SERVICE } from '../../config/services';

type ValidateTokenResponse = {
  data?: {
    valid?: boolean;
    user?: CurrentUser;
    token?: string;
  };
};

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    @Inject(MS_USERS_SERVICE)
    private readonly msUsersClient: ClientProxy,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthRequest>();
    const token = this.extractTokenFromHeader(request);

    if (!token) {
      throw new UnauthorizedException('Token no proporcionado');
    }

    try {
      const response = await firstValueFrom(
        this.msUsersClient.send<ValidateTokenResponse>(
          'users.auth.validate.token',
          {
            token,
            requestMeta: getRequestMeta(request as Request),
          },
        ),
      );

      if (
        !response?.data?.valid ||
        !response.data.user ||
        !response.data.token
      ) {
        throw new UnauthorizedException('Token inválido');
      }

      request.user = response.data.user;
      request.token = response.data.token;
    } catch {
      throw new UnauthorizedException('Token inválido o expirado');
    }

    return true;
  }

  private extractTokenFromHeader(request: Request): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}
