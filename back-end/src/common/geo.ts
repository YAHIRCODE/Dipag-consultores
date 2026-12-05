// Utilidades de georreferencia para el calificador de zona.

export interface Punto {
  lat: number;
  lng: number;
}

/** Lee "19.3182, -98.2375" (o separado por espacio). null si no son coordenadas. */
export function leerCoordenadas(texto?: string | null): Punto | null {
  // Anclado y con decimales: "Calle Hidalgo 15, 2do piso" no son coordenadas
  const m = texto?.match(
    /^\s*(-?\d{1,2}\.\d+)\s*(?:,|\s)\s*(-?\d{1,3}\.\d+)\s*$/,
  );
  if (!m) return null;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng };
}

/** Distancia en metros (fórmula de Haversine). null si falta alguna coordenada. */
export function distanciaMetros(a?: string | null, b?: string | null) {
  const p = leerCoordenadas(a);
  const q = leerCoordenadas(b);
  if (!p || !q) return null;
  const rad = (g: number) => (g * Math.PI) / 180;
  const h =
    Math.sin(rad(q.lat - p.lat) / 2) ** 2 +
    Math.cos(rad(p.lat)) *
      Math.cos(rad(q.lat)) *
      Math.sin(rad(q.lng - p.lng) / 2) ** 2;
  return Math.round(6371000 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)));
}

export const MENSAJE_FUERA_DE_ZONA =
  'Técnico fuera de zona, uso de app de geolocalización';

export function calificar(distancia: number | null, radioMetros: number) {
  if (distancia === null) return 'Sin coordenadas';
  return distancia > radioMetros ? MENSAJE_FUERA_DE_ZONA : 'Dentro de zona';
}
