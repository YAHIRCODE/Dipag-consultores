import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISO_KEY } from '../decorators/permiso.decorator';

// Debe ir después de AuthGuard('jwt'): usa los permisos que la estrategia JWT dejó en request.user
@Injectable()
export class PermisosGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requeridos = this.reflector.getAllAndOverride<string[]>(PERMISO_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requeridos || requeridos.length === 0) return true;

    const { user } = context
      .switchToHttp()
      .getRequest<{ user?: { permisos?: string[] } }>();
    const tiene = requeridos.some((p) => user?.permisos?.includes(p));

    if (!tiene) {
      throw new ForbiddenException(
        'No tienes permiso para acceder a este módulo',
      );
    }
    return true;
  }
}
