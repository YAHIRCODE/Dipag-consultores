export type Role = 'admin' | 'supervisor' | 'tecnico';

export const ROLE_LABEL: Record<Role, string> = {
  admin: 'Administrador',
  supervisor: 'Supervisor',
  tecnico: 'Técnico',
};

export interface User {
  id: string;
  nombre: string;
  role: Role;
}

export type FolioStatus = 'en_proceso' | 'finalizado' | 'fuera_de_zona';

export const STATUS_LABEL: Record<FolioStatus, string> = {
  en_proceso: 'En proceso',
  finalizado: 'Finalizado',
  fuera_de_zona: 'Fuera de zona',
};

export const ZONAS = ['Guadalajara', 'Monterrey', 'Ciudad de México'] as const;
export type Zona = (typeof ZONAS)[number];
export type ZonaContext = Zona | 'todas';

/** Ubicación de un folio. Las coordenadas pueden faltar (p. ej. folios capturados solo con texto). */
export interface Ubicacion {
  direccion: string;
  lat: number | null;
  lng: number | null;
}

export interface UbicacionesFolio {
  domicilio: Ubicacion;
  terminal: Ubicacion | null;
  tecnico: Ubicacion | null;
}

export interface Folio {
  id: string;
  folio: string;
  expediente: string;
  empresa: string;
  centroTrabajo: string;
  tecnico: string;
  zona: Zona;
  estado: FolioStatus;
  /** Dirección del domicilio (atajo de `ubicaciones.domicilio.direccion`). */
  ubicacion: string;
  telefonos: string[];
  /** ISO 8601 */
  creadoEn: string;
  ubicaciones: UbicacionesFolio;
  /** Texto original que generó el folio (tabla `cadenas_texto`). */
  textoOriginal: string;
  cadenaId: number;
  /** Etiquetas del `campo_memoria`. */
  tags: string[];
}

export interface NewFolioInput {
  folio: string;
  expediente: string;
  empresa: string;
  centroTrabajo: string;
  tecnico: string;
  zona: Zona;
  ubicacion: string;
  telefonos: string[];
  textoOriginal: string;
  tags: string[];
}

export type EstadoEditable = Exclude<FolioStatus, 'fuera_de_zona'>;
export type FolioPatch = Partial<Pick<Folio, 'estado' | 'tags'>>;

export interface Empresa {
  id: string;
  nombre: string;
  rfc: string;
  contacto: string;
  telefono: string;
  activa: boolean;
}
export type EmpresaInput = Omit<Empresa, 'id'>;

export interface Usuario {
  id: string;
  nombre: string;
  expediente: string;
  correo: string;
  rol: Role;
  zona: Zona;
  activo: boolean;
}
export interface UsuarioInput extends Omit<Usuario, 'id'> {
  /** Credencial: obligatoria al crear; al editar, si se envía, restablece la contraseña. */
  password?: string;
}

export type View = 'operativo' | 'folios' | 'reportes' | 'ingesta' | 'empresas' | 'usuarios';
