/** Memoria local de valores confirmados, usada para sugerir chips en la ingesta. */

export interface Memory {
  empresas: string[];
  centros: string[];
  ubicaciones: string[];
}

const KEY = 'dipag.ingesta.memoria.v1';

const DEFAULT_MEMORY: Memory = {
  empresas: [
    'Industrias Rivera S.A. de C.V.',
    'Comercializadora Delta',
    'Logística del Pacífico',
    'Alimentos La Sierra',
    'Aceros Monterrey',
  ],
  centros: ['Planta Zapopan', 'Bodega Tlaquepaque', 'Sucursal Centro', 'Planta Tlajomulco', 'Almacén El Salto'],
  ubicaciones: [
    'Av. Vallarta 3200, Zapopan, Jal.',
    'Periférico Sur 7800, Tlaquepaque, Jal.',
    'Camino Real a Colima 910, Tlajomulco, Jal.',
  ],
};

export function loadMemory(): Memory {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_MEMORY;
    const parsed = JSON.parse(raw) as Partial<Memory>;
    return {
      empresas: parsed.empresas ?? DEFAULT_MEMORY.empresas,
      centros: parsed.centros ?? DEFAULT_MEMORY.centros,
      ubicaciones: parsed.ubicaciones ?? DEFAULT_MEMORY.ubicaciones,
    };
  } catch {
    return DEFAULT_MEMORY;
  }
}

function addUnique(list: string[], value: string): string[] {
  const v = value.trim();
  if (!v) return list;
  return [v, ...list.filter((x) => x.toLowerCase() !== v.toLowerCase())].slice(0, 30);
}

export function rememberValues(
  mem: Memory,
  v: { empresa: string; centro: string; ubicaciones: string[] },
): Memory {
  const next: Memory = {
    empresas: addUnique(mem.empresas, v.empresa),
    centros: addUnique(mem.centros, v.centro),
    ubicaciones: v.ubicaciones.reduce(addUnique, mem.ubicaciones),
  };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* almacenamiento no disponible: la memoria vive solo en la sesión */
  }
  return next;
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

/** Sugerencias de la memoria cercanas al valor actual (o las más recientes si está vacío). */
export function suggest(list: string[], current: string, exclude: string[] = [], limit = 5): string[] {
  const skip = new Set([current, ...exclude].map(norm));
  const tokens = norm(current)
    .split(/\W+/)
    .filter((t) => t.length > 2);
  const candidates = list.filter((x) => !skip.has(norm(x)));
  if (tokens.length === 0) return candidates.slice(0, limit);
  const scored = candidates
    .map((x) => ({ x, s: tokens.filter((t) => norm(x).includes(t)).length }))
    .filter((r) => r.s > 0)
    .sort((a, b) => b.s - a.s);
  return scored.slice(0, limit).map((r) => r.x);
}
