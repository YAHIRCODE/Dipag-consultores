export type Rol = 'admin' | 'supervisor' | 'tecnico';
export const ROLES: Record<Rol, string> = { admin: 'Administrador', supervisor: 'Supervisor', tecnico: 'Técnico' };

export interface Perfil {
  id_usuario: number;
  rol: Rol;
  nombre: string;
  expediente: string | null;
  permisos: string[];
  /** Sesión de la demo pública: usuarios y empresas quedan en solo lectura. */
  demo?: boolean;
}

export interface Empresa {
  id_empresa: number;
  nombre: string;
  expediente: string;
  direccion: string | null;
  telefono: string | null;
  email: string | null;
  contacto_principal: string | null;
  activo: boolean;
}

export interface Usuario {
  id_usuario: number;
  nombre: string;
  username: string | null;
  expediente: string | null;
  telefono: string | null;
  email: string | null;
  ip: string | null;
  rol: Rol;
  activo: boolean;
  bloqueado: boolean;
  permisos: string[] | null;
  empresa?: Empresa | null;
}

export interface Opcion {
  id: number;
  descripcion: string;
  activo: boolean;
}

export type Estado = 'proceso' | 'finalizado' | 'no terminado';

export interface Folio {
  id_folio: number;
  folio_codigo: string | null;
  centro_trabajo: string;
  tipo_problema: string;
  status: Estado;
  uso_app: boolean;
  telefono_cliente: string;
  ubicacion_domicilio: string;
  ubicacion_terminal: string;
  ubicacion_tecnico: string;
  campo_memoria: string | null;
  fecha_creacion: string;
  usuario?: Usuario | null;
  empresa?: Empresa | null;
  texto_original?: string | null;
}

/** Respuesta de GET /folios/mi-trabajo: el resumen del técnico autenticado. */
export interface MiTrabajo {
  radio_zona_metros: number;
  hoy: { capturados: number; finalizados: number; pendientes: number };
  total: { proceso: number; no_terminado: number; finalizado: number };
  pendientes_total: number;
  por_terminar: {
    id_folio: number;
    folio_codigo: string | null;
    centro_trabajo: string;
    tipo_problema: string;
    status: Estado;
    fecha_creacion: string;
    empresa: string | null;
    distancia_metros: number | null;
    fuera_de_zona: boolean | null;
  }[];
}
