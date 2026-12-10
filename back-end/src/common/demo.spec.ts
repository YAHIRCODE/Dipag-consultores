import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { SinDemoGuard } from './demo';

const contexto = (user?: { demo?: boolean }) =>
  ({
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  }) as unknown as ExecutionContext;

describe('SinDemoGuard', () => {
  const guard = new SinDemoGuard();

  it('deja pasar una sesión normal', () => {
    expect(guard.canActivate(contexto({}))).toBe(true);
  });

  it('rechaza una sesión de la demo pública', () => {
    expect(() => guard.canActivate(contexto({ demo: true }))).toThrow(
      ForbiddenException,
    );
  });
});
