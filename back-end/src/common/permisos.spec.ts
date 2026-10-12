import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PermisosGuard } from './guards/permisos.guard';
import { PERMISOS, permisosEfectivos } from './permisos';

describe('permisosEfectivos', () => {
  it('el admin siempre tiene todos', () => {
    expect(permisosEfectivos('admin', [])).toEqual([...PERMISOS]);
  });
  it('sin asignación usa los del rol', () => {
    expect(permisosEfectivos('tecnico', null)).toEqual([
      'dashboard',
      'folios',
      'captura',
    ]);
    expect(permisosEfectivos('supervisor', undefined)).toContain(
      'reportes_avanzados',
    );
  });
  it('con asignación del admin usa solo esa lista (aunque sea vacía)', () => {
    expect(permisosEfectivos('tecnico', ['folios'])).toEqual(['folios']);
    expect(permisosEfectivos('supervisor', [])).toEqual([]);
  });
});

describe('PermisosGuard', () => {
  const contexto = (user: unknown) =>
    ({
      getHandler: () => undefined,
      getClass: () => undefined,
      switchToHttp: () => ({ getRequest: () => ({ user }) }),
    }) as unknown as ExecutionContext;

  const guardCon = (requeridos: string[] | undefined) => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(requeridos),
    } as unknown as Reflector;
    return new PermisosGuard(reflector);
  };

  it('deja pasar si la ruta no exige permiso', () => {
    expect(guardCon(undefined).canActivate(contexto({}))).toBe(true);
  });
  it('deja pasar si el usuario tiene el permiso', () => {
    expect(
      guardCon(['reportes']).canActivate(contexto({ permisos: ['reportes'] })),
    ).toBe(true);
  });
  it('con varios permisos exigidos basta con uno', () => {
    expect(
      guardCon(['reportes', 'folios']).canActivate(
        contexto({ permisos: ['folios'] }),
      ),
    ).toBe(true);
  });
  it('rechaza si no lo tiene o no hay usuario', () => {
    expect(() =>
      guardCon(['reportes']).canActivate(contexto({ permisos: ['folios'] })),
    ).toThrow(ForbiddenException);
    expect(() =>
      guardCon(['reportes']).canActivate(contexto(undefined)),
    ).toThrow(ForbiddenException);
  });
});
