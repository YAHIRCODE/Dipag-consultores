import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';

/**
 * Demo pública (DEMO_PUBLICO=1): cualquiera entra con un clic como técnico,
 * supervisor o administrador de prueba, sin contraseña. Esas sesiones llevan
 * demo: true en el token y no pueden tocar usuarios, empresas ni crear casillas.
 */
export const demoPublico = () => process.env.DEMO_PUBLICO === '1';

export const ROLES_DEMO = ['tecnico', 'supervisor', 'admin'] as const;
export type RolDemo = (typeof ROLES_DEMO)[number];

/** Cuenta de los datos de demostración (scripts/seed-demo.js) que usa cada rol. */
export const CUENTAS_DEMO: Record<
  RolDemo,
  { username: string } | { expediente: string }
> = {
  tecnico: { expediente: 'T-001' },
  supervisor: { username: 'supervisor' },
  admin: { username: 'admin' },
};

/** Las sesiones de demo duran poco: quien prueba vuelve a entrar con un clic. */
export const DURACION_SESION_DEMO = '2h';

/** Rechaza la acción en una sesión de la demo pública. Va después de AuthGuard('jwt'). */
@Injectable()
export class SinDemoGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const { user } = context
      .switchToHttp()
      .getRequest<{ user?: { demo?: boolean } }>();
    if (user?.demo) {
      throw new ForbiddenException(
        'No disponible en la demo pública: esta parte es de solo lectura',
      );
    }
    return true;
  }
}
