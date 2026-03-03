import {
  UnauthorizedException,
  createParamDecorator,
  type ExecutionContext,
} from '@nestjs/common';
import type { AuthRequest } from '../interfaces/auth-request.interface';

export const User = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<AuthRequest>();

    if (!request.user) {
      throw new UnauthorizedException(
        'User not found in request. Make sure to use AuthGuard.',
      );
    }

    return request.user;
  },
);
