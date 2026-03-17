import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';
import type { AuthRequest } from '../interfaces/auth-request.interface';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthRequest>();
    const userRole = request.user?.rol;

    if (!userRole) {
      throw new UnauthorizedException('Usuario no autenticado');
    }

    if (!requiredRoles.includes(userRole)) {
      console.warn(
        `[RolesGuard] ACCESO DENEGADO — rol del usuario: "${userRole}" | roles requeridos: [${requiredRoles.join(', ')}]`,
      );
      throw new ForbiddenException('No tiene permisos para esta acción');
    }

    return true;
  }
}
