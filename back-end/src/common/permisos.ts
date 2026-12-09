// Permisos por módulo/página. El rol define el "techo" (@Roles) y el permiso lo afina por usuario.
export const PERMISOS = [
  'dashboard', // panel general (admin y supervisor): pastel por centro de trabajo y últimos folios
  'folios', // consultar, actualizar y borrar folios
  'captura', // capturar la cadena de texto y crear folios
  'reportes', // reporte general y exportaciones
  'reportes_avanzados', // reporte por centro -> empresa -> técnico -> folios
] as const;

export type Permiso = (typeof PERMISOS)[number];
export type Rol = 'admin' | 'tecnico' | 'supervisor';

// Permisos que tiene cada rol mientras el admin no le asigne otros a un usuario
export const PERMISOS_POR_ROL: Record<Rol, readonly Permiso[]> = {
  admin: PERMISOS,
  supervisor: ['dashboard', 'folios', 'reportes', 'reportes_avanzados'],
  // El panel general es solo de administrador y supervisor; el técnico tiene "Mi trabajo" (folios)
  tecnico: ['folios', 'captura'],
};

/**
 * Permisos reales de un usuario:
 * - admin: todos, siempre.
 * - si el admin le asignó una lista (aunque esté vacía), esa lista.
 * - si no (null), los de su rol.
 */
export function permisosEfectivos(
  rol: Rol,
  asignados?: string[] | null,
): string[] {
  if (rol === 'admin') return [...PERMISOS];
  return [...(asignados ?? PERMISOS_POR_ROL[rol])];
}
