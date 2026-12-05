import type { Folio, Ubicacion } from '../types';

export interface Grupo {
  clave: string;
  total: number;
  enProceso: number;
  finalizados: number;
  alertas: number;
}

export type CampoAgrupacion = 'centroTrabajo' | 'empresa' | 'tecnico';

export function agrupar(folios: Folio[], campo: CampoAgrupacion): Grupo[] {
  const mapa = new Map<string, Grupo>();
  for (const f of folios) {
    const clave = f[campo];
    const g = mapa.get(clave) ?? { clave, total: 0, enProceso: 0, finalizados: 0, alertas: 0 };
    g.total += 1;
    if (f.estado === 'en_proceso') g.enProceso += 1;
    else if (f.estado === 'finalizado') g.finalizados += 1;
    else g.alertas += 1;
    mapa.set(clave, g);
  }
  return [...mapa.values()].sort((a, b) => b.total - a.total || a.clave.localeCompare(b.clave, 'es'));
}

export function porcentaje(parte: number, total: number): number {
  return total > 0 ? Math.round((parte / total) * 100) : 0;
}

/** Distancia en km entre dos ubicaciones (fórmula de Haversine). `null` si falta alguna coordenada. */
export function distanciaKm(a: Ubicacion | null, b: Ubicacion | null): number | null {
  if (!a || !b || a.lat === null || a.lng === null || b.lat === null || b.lng === null) return null;
  const rad = (g: number) => (g * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}
