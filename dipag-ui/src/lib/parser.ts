export type FieldKey =
  | 'expediente'
  | 'folio'
  | 'telefonos'
  | 'empresa'
  | 'centroTrabajo'
  | 'ubicaciones';

export interface ParsedIngesta {
  expediente: string;
  folio: string;
  telefonos: string[];
  empresa: string;
  centroTrabajo: string;
  ubicaciones: string[];
  /** Confianza por campo, 0 a 1. 0 = no encontrado. */
  fieldConfidence: Record<FieldKey, number>;
  /** Confianza global, 0 a 100. */
  confidence: number;
}

const WEIGHTS: Record<FieldKey, number> = {
  expediente: 0.2,
  folio: 0.25,
  telefonos: 0.15,
  empresa: 0.15,
  centroTrabajo: 0.1,
  ubicaciones: 0.15,
};

/** Etiquetas que cierran un valor libre (empresa, centro, ubicación). */
const STOP =
  'expediente|exp|siniestro|folio|tel[eé]fonos?|tel|cel|contacto|empresa|raz[oó]n social|asegurado|cliente|centro de trabajo|centro|planta|sucursal|ubicaci[oó]n(?:es)?|direcci[oó]n|domicilio|coordenadas';

function labeled(text: string, labels: string): string[] {
  const re = new RegExp(
    `(?:${labels})\\s*:\\s*(.+?)(?=\\s*[,;|]?\\s*(?:${STOP})\\s*:|\\r?\\n|$)`,
    'gi',
  );
  const out: string[] = [];
  for (const m of text.matchAll(re)) {
    const v = m[1].trim().replace(/[,;|]+$/, '').trim();
    if (v) out.push(v);
  }
  return out;
}

function normalizePhone(raw: string): string | null {
  let d = raw.replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('52')) d = d.slice(2);
  if (d.length === 13 && d.startsWith('521')) d = d.slice(3);
  if (d.length !== 10) return null;
  // Lada de 2 dígitos (33, 55, 81) → 2-4-4; el resto → 3-3-4.
  const twoDigit = ['33', '55', '81'].includes(d.slice(0, 2));
  return twoDigit
    ? `${d.slice(0, 2)} ${d.slice(2, 6)} ${d.slice(6)}`
    : `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`;
}

function unique<T>(items: T[]): T[] {
  return [...new Set(items)];
}

export function normalizeText(text: string): string {
  return text
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function parseIngesta(input: string): ParsedIngesta {
  const text = normalizeText(input);
  const conf: Record<FieldKey, number> = {
    expediente: 0,
    folio: 0,
    telefonos: 0,
    empresa: 0,
    centroTrabajo: 0,
    ubicaciones: 0,
  };

  // Expediente
  let expediente = '';
  const expLabeled = text.match(/(?:expediente|exp\.?|siniestro)\s*[:#-]?\s*([A-Z0-9][A-Z0-9\-/]{4,})/i);
  if (expLabeled) {
    expediente = expLabeled[1].toUpperCase();
    conf.expediente = 0.95;
  } else {
    const expShape = text.match(/\b\d{4}-[A-Z]{2,4}-\d{3,6}\b/i);
    if (expShape) {
      expediente = expShape[0].toUpperCase();
      conf.expediente = 0.7;
    }
  }

  // Folio
  let folio = '';
  const folioLabeled = text.match(/folio\s*[:#-]?\s*([A-Z0-9][A-Z0-9-]{3,})/i);
  if (folioLabeled) {
    folio = folioLabeled[1].toUpperCase();
    conf.folio = 0.95;
  }

  // Teléfonos (se excluyen expediente y folio para no confundir dígitos)
  let phoneText = text;
  for (const v of [expediente, folio]) if (v) phoneText = phoneText.split(v).join(' ');
  const hasTelLabel = /tel[eé]fonos?|tel\b|cel\b|contacto/i.test(phoneText);
  const phoneMatches = phoneText.match(/(?:\+?52[\s-]?)?(?:\(?\d{2,3}\)?[\s.-]?)?\d{3,4}[\s.-]?\d{4}/g) ?? [];
  const telefonos = unique(
    phoneMatches.map(normalizePhone).filter((p): p is string => p !== null),
  );
  if (telefonos.length) conf.telefonos = hasTelLabel ? 0.9 : 0.72;

  // Empresa, centro de trabajo y ubicaciones
  const empresaVals = labeled(text, 'empresa|raz[oó]n social|asegurado|cliente');
  const empresa = empresaVals[0] ?? '';
  if (empresa) conf.empresa = 0.9;

  const centroVals = labeled(text, 'centro de trabajo|planta|sucursal|centro');
  const centroTrabajo = centroVals[0] ?? '';
  if (centroTrabajo) conf.centroTrabajo = 0.9;

  const ubicaciones = labeled(text, 'ubicaci[oó]n(?:es)?|direcci[oó]n|domicilio|coordenadas')
    .flatMap((v) => v.split(/\s+\/\s+|\s*\|\s*/))
    .map((v) => v.trim())
    .filter(Boolean);
  for (const m of text.matchAll(/(-?\d{1,2}\.\d{4,})\s*,\s*(-?\d{2,3}\.\d{4,})/g)) {
    ubicaciones.push(`${m[1]}, ${m[2]}`);
  }
  const ubicUnique = unique(ubicaciones);
  if (ubicUnique.length) conf.ubicaciones = 0.85;

  const score = (Object.keys(WEIGHTS) as FieldKey[]).reduce(
    (acc, k) => acc + WEIGHTS[k] * conf[k],
    0,
  );

  return {
    expediente,
    folio,
    telefonos,
    empresa,
    centroTrabajo,
    ubicaciones: ubicUnique,
    fieldConfidence: conf,
    confidence: Math.round(score * 100),
  };
}

export const SAMPLE_TEXT = `Expediente: 2026-GDL-00481
Folio: 784512
Empresa: Industrias Rivera S.A. de C.V.
Centro de trabajo: Planta Zapopan
Tel: 33 1234 5678 / (33) 8765-4321
Ubicación: Av. Vallarta 3200, Zapopan, Jal. / Camino Real a Colima 910, Tlajomulco, Jal.
Coordenadas: 20.6736, -103.3440`;
