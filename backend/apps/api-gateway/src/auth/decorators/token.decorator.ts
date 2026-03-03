import {
  UnauthorizedException,
  createParamDecorator,
  type ExecutionContext,
} from '@nestjs/common';
import type { AuthRequest } from '../interfaces/auth-request.interface';

export const Token = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<AuthRequest>();

    if (!request.token) {
      throw new UnauthorizedException('Token not found in request.');
    }

    return request.token;
  },
);
