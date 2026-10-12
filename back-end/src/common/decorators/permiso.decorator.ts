import { SetMetadata } from '@nestjs/common';
import { Permiso } from '../permisos';

export const PERMISO_KEY = 'permiso';
// El usuario necesita AL MENOS UNO de los permisos indicados
export const RequierePermiso = (...permisos: Permiso[]) =>
  SetMetadata(PERMISO_KEY, permisos);
