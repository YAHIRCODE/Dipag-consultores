/**
 * DIPAG · Seguimiento operativo — aplicación completa en un solo archivo.
 *
 * Incluye: layout (sidebar + header), supervisión de folios, panel operativo (API NestJS + JWT)
 * y captura inteligente de texto. Requiere React 18, Tailwind CSS 3 y lucide-react.
 *
 * Uso:  import DipagSeguimiento from './DipagSeguimiento';  →  <DipagSeguimiento />
 */
import { type ButtonHTMLAttributes, createContext, type FormEvent, forwardRef, ReactNode, useCallback, useContext, useDeferredValue, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardPaste,
  Clock,
  Copy,
  Download,
  Eraser,
  ExternalLink,
  FileInput,
  FileSpreadsheet,
  FileStack,
  FileText,
  Gauge,
  Globe2,
  Home,
  KeyRound,
  LayoutDashboard,
  Loader2,
  LocateFixed,
  LucideIcon,
  MapPin,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  Search,
  SearchX,
  Smartphone,
  Sparkles,
  Table,
  Trophy,
  UserCog,
  X,
} from 'lucide-react';

/**
 * URL base de la API REST (NestJS), por ejemplo 'http://localhost:3000/api'.
 * Vacía = modo demostración: la app funciona con datos de ejemplo, sin backend.
 */
const API_URL = '';

/* ========================================================================== */
/* types.ts */
/* ========================================================================== */
type Role = 'admin' | 'supervisor' | 'tecnico';

const ROLE_LABEL: Record<Role, string> = {
  admin: 'Administrador',
  supervisor: 'Supervisor',
  tecnico: 'Técnico',
};

interface User {
  id: string;
  nombre: string;
  role: Role;
}

type FolioStatus = 'en_proceso' | 'finalizado' | 'fuera_de_zona';

const STATUS_LABEL: Record<FolioStatus, string> = {
  en_proceso: 'En proceso',
  finalizado: 'Finalizado',
  fuera_de_zona: 'Fuera de zona',
};

const ZONAS = ['Guadalajara', 'Monterrey', 'Ciudad de México'] as const;
type Zona = (typeof ZONAS)[number];
type ZonaContext = Zona | 'todas';

/** Ubicación de un folio. Las coordenadas pueden faltar (p. ej. folios capturados solo con texto). */
interface Ubicacion {
  direccion: string;
  lat: number | null;
  lng: number | null;
}

interface UbicacionesFolio {
  domicilio: Ubicacion;
  terminal: Ubicacion | null;
  tecnico: Ubicacion | null;
}

interface Folio {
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

interface NewFolioInput {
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

type EstadoEditable = Exclude<FolioStatus, 'fuera_de_zona'>;
type FolioPatch = Partial<Pick<Folio, 'estado' | 'tags'>>;

interface Empresa {
  id: string;
  nombre: string;
  rfc: string;
  contacto: string;
  telefono: string;
  activa: boolean;
}
type EmpresaInput = Omit<Empresa, 'id'>;

interface Usuario {
  id: string;
  nombre: string;
  expediente: string;
  correo: string;
  rol: Role;
  zona: Zona;
  activo: boolean;
}
interface UsuarioInput extends Omit<Usuario, 'id'> {
  /** Credencial: obligatoria al crear; al editar, si se envía, restablece la contraseña. */
  password?: string;
}

type View = 'operativo' | 'folios' | 'reportes' | 'ingesta' | 'empresas' | 'usuarios';

/* ========================================================================== */
/* lib/cn.ts */
/* ========================================================================== */
function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

/* ========================================================================== */
/* lib/format.ts */
/* ========================================================================== */
const dateFmt = new Intl.DateTimeFormat('es-MX', { day: '2-digit', month: 'short' });
const timeFmt = new Intl.DateTimeFormat('es-MX', { hour: '2-digit', minute: '2-digit', hour12: false });
const longDateFmt = new Intl.DateTimeFormat('es-MX', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

function isToday(iso: string, now: Date = new Date()): boolean {
  const d = new Date(iso);
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

function formatDate(iso: string): string {
  return dateFmt.format(new Date(iso)).replace('.', '');
}

function formatTime(iso: string): string {
  return timeFmt.format(new Date(iso));
}

function formatDateTime(iso: string): string {
  return isToday(iso) ? `Hoy ${formatTime(iso)}` : `${formatDate(iso)} ${formatTime(iso)}`;
}

function formatLongDate(d: Date = new Date()): string {
  const s = longDateFmt.format(d);
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/* ========================================================================== */
/* lib/parser.ts */
/* ========================================================================== */
type FieldKey =
  | 'expediente'
  | 'folio'
  | 'telefonos'
  | 'empresa'
  | 'centroTrabajo'
  | 'ubicaciones';

interface ParsedIngesta {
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

function normalizeText(text: string): string {
  return text
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function parseIngesta(input: string): ParsedIngesta {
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

const SAMPLE_TEXT = `Expediente: 2026-GDL-00481
Folio: 784512
Empresa: Industrias Rivera S.A. de C.V.
Centro de trabajo: Planta Zapopan
Tel: 33 1234 5678 / (33) 8765-4321
Ubicación: Av. Vallarta 3200, Zapopan, Jal. / Camino Real a Colima 910, Tlajomulco, Jal.
Coordenadas: 20.6736, -103.3440`;

/* ========================================================================== */
/* lib/memory.ts */
/* ========================================================================== */
/** Memoria local de valores confirmados, usada para sugerir chips en la ingesta. */

interface Memory {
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

function loadMemory(): Memory {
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

function rememberValues(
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
function suggest(list: string[], current: string, exclude: string[] = [], limit = 5): string[] {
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

/* ========================================================================== */
/* lib/export.ts */
/* ========================================================================== */
const HEADERS = ['Folio', 'Expediente', 'Empresa', 'Centro de trabajo', 'Técnico', 'Zona', 'Estado', 'Ubicación', 'Teléfonos', 'Creado'];

function toRows(folios: Folio[]): string[][] {
  return folios.map((f) => [
    f.folio,
    f.expediente,
    f.empresa,
    f.centroTrabajo,
    f.tecnico,
    f.zona,
    STATUS_LABEL[f.estado],
    f.ubicacion,
    f.telefonos.join(' / '),
    formatDateTime(f.creadoEn),
  ]);
}

function stamp(): string {
  return new Date().toISOString().slice(0, 10);
}

function download(filename: string, mime: string, content: string, bom = false): void {
  const blob = new Blob([bom ? '﻿' : '', content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function htmlTable(folios: Folio[]): string {
  const head = HEADERS.map((h) => `<th>${escapeHtml(h)}</th>`).join('');
  const body = toRows(folios)
    .map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`)
    .join('');
  return `<table border="1" cellspacing="0" cellpadding="4"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}

function exportCsv(folios: Folio[]): void {
  const esc = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const lines = [HEADERS, ...toRows(folios)].map((r) => r.map(esc).join(','));
  download(`folios-${stamp()}.csv`, 'text/csv', lines.join('\r\n'), true);
}

/** Excel abre tablas HTML con extensión .xls sin dependencias adicionales. */
function exportExcel(folios: Folio[]): void {
  const html = `<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body>${htmlTable(folios)}</body></html>`;
  download(`folios-${stamp()}.xls`, 'application/vnd.ms-excel', html, true);
}

/** Abre una vista imprimible; el usuario elige "Guardar como PDF" en el diálogo de impresión. */
function exportPdf(folios: Folio[]): void {
  const w = window.open('', '_blank');
  if (!w) return;
  w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Folios ${stamp()}</title>
<style>body{font:12px Inter,Arial,sans-serif;color:#0f172a;margin:24px}h1{font-size:16px;margin:0 0 12px}
table{border-collapse:collapse;width:100%}th,td{border:1px solid #e2e8f0;padding:4px 6px;text-align:left;font-size:11px}
th{background:#f8fafc;text-transform:uppercase;letter-spacing:.04em;font-size:10px;color:#64748b}</style></head>
<body><h1>DIPAG · Folios (${folios.length})</h1>${htmlTable(folios)}</body></html>`);
  w.document.close();
  w.focus();
  w.print();
}

/* ========================================================================== */
/* api/http.ts */
/* ========================================================================== */
const BASE_URL = API_URL.replace(/\/$/, '');

const hasApi = BASE_URL.length > 0;

class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

function authHeaders(): Record<string, string> {
  try {
    const token = localStorage.getItem('token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(),
      ...(init.headers ?? {}),
    },
  });
  if (!res.ok) {
    throw new ApiError(`Error ${res.status} al consultar ${path}`, res.status);
  }
  return (await res.json()) as T;
}

/* ========================================================================== */
/* lib/reportes.ts */
/* ========================================================================== */
interface Grupo {
  clave: string;
  total: number;
  enProceso: number;
  finalizados: number;
  alertas: number;
}

type CampoAgrupacion = 'centroTrabajo' | 'empresa' | 'tecnico';

function agrupar(folios: Folio[], campo: CampoAgrupacion): Grupo[] {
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

function porcentaje(parte: number, total: number): number {
  return total > 0 ? Math.round((parte / total) * 100) : 0;
}

/** Distancia en km entre dos ubicaciones (fórmula de Haversine). `null` si falta alguna coordenada. */
function distanciaKm(a: Ubicacion | null, b: Ubicacion | null): number | null {
  if (!a || !b || a.lat === null || a.lng === null || b.lat === null || b.lng === null) return null;
  const rad = (g: number) => (g * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/* ========================================================================== */
/* api/mockData.ts */
/* ========================================================================== */
interface CentroSeed {
  nombre: string;
  zona: Zona;
  abbr: string;
  direccion: string;
  lat: number;
  lng: number;
  empresas: string[];
}

const CENTROS: CentroSeed[] = [
  { nombre: 'Planta Zapopan', zona: 'Guadalajara', abbr: 'GDL', direccion: 'Av. Vallarta 3200, Zapopan, Jal.', lat: 20.7214, lng: -103.3918, empresas: ['Industrias Rivera S.A. de C.V.', 'Comercializadora Delta', 'Alimentos La Sierra'] },
  { nombre: 'Bodega Tlaquepaque', zona: 'Guadalajara', abbr: 'GDL', direccion: 'Periférico Sur 7800, Tlaquepaque, Jal.', lat: 20.5998, lng: -103.3167, empresas: ['Logística del Pacífico', 'Industrias Rivera S.A. de C.V.'] },
  { nombre: 'Planta Tlajomulco', zona: 'Guadalajara', abbr: 'GDL', direccion: 'Camino Real a Colima 910, Tlajomulco, Jal.', lat: 20.4735, lng: -103.4471, empresas: ['Alimentos La Sierra', 'Logística del Pacífico'] },
  { nombre: 'Planta Apodaca', zona: 'Monterrey', abbr: 'MTY', direccion: 'Av. Industrial 455, Apodaca, N.L.', lat: 25.7818, lng: -100.1883, empresas: ['Plásticos del Norte', 'Aceros Monterrey'] },
  { nombre: 'Nave San Nicolás', zona: 'Monterrey', abbr: 'MTY', direccion: 'Carr. a Laredo km 12, Escobedo, N.L.', lat: 25.7967, lng: -100.318, empresas: ['Aceros Monterrey', 'Plásticos del Norte', 'Constructora Ibarra'] },
  { nombre: 'Planta Iztapalapa', zona: 'Ciudad de México', abbr: 'CDMX', direccion: 'Calz. Ermita Iztapalapa 2310, CDMX', lat: 19.3574, lng: -99.0925, empresas: ['Grupo Textil Anáhuac', 'Constructora Ibarra'] },
];

const PROBLEMAS = [
  'Falla en equipo de bombeo',
  'Daño en estructura de racks',
  'Corto circuito en tablero',
  'Inundación en bodega',
  'Incendio en almacén',
  'Robo de mercancía',
  'Daño por viento',
  'Falla eléctrica',
];

const TECNICOS: Record<Zona, { nombre: string; expediente: string }[]> = {
  Guadalajara: [
    { nombre: 'Mauricio Torres', expediente: 'TEC-0142' },
    { nombre: 'Daniela Ortiz', expediente: 'TEC-0098' },
  ],
  Monterrey: [
    { nombre: 'Jorge Prieto', expediente: 'TEC-0211' },
    { nombre: 'Luis Ramírez', expediente: 'TEC-0177' },
  ],
  'Ciudad de México': [{ nombre: 'Sofía Beltrán', expediente: 'TEC-0230' }],
};

/** Generador pseudoaleatorio determinista para que los datos de ejemplo no cambien entre cargas. */
function rng(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const LADA: Record<Zona, string> = { Guadalajara: '33', Monterrey: '81', 'Ciudad de México': '55' };

function buildMockFolios(now: Date = new Date()): Folio[] {
  const r = rng(7);
  const pick = <T,>(list: T[]): T => list[Math.floor(r() * list.length)];
  const out: Folio[] = [];

  for (let i = 0; i < 64; i++) {
    const c = pick(CENTROS);
    const empresa = pick(c.empresas);
    const t = pick(TECNICOS[c.zona]);
    const roll = r();
    const estado: FolioStatus = roll < 0.55 ? 'finalizado' : roll < 0.88 ? 'en_proceso' : 'fuera_de_zona';
    const minutos = i < 40 ? 6 + i * 11 : 840 + (i - 40) * 95;
    const folio = String(784700 - i * 5);
    const expediente = `2026-${c.abbr}-${String(480 - i).padStart(5, '0')}`;
    const problema = pick(PROBLEMAS);
    const tel = `${LADA[c.zona]} ${String(1000 + Math.floor(r() * 8999))} ${String(1000 + Math.floor(r() * 8999))}`;

    const domicilio: Ubicacion = { direccion: c.direccion, lat: c.lat + (r() - 0.5) * 0.004, lng: c.lng + (r() - 0.5) * 0.004 };
    const terminal: Ubicacion = { direccion: `Terminal de captura · ${c.zona}`, lat: c.lat + (r() - 0.5) * 0.012, lng: c.lng + (r() - 0.5) * 0.012 };
    const lejos = estado === 'fuera_de_zona';
    const desvio = lejos ? 0.12 : 0.006;
    const posicion: Ubicacion = { direccion: 'Posición GPS del técnico', lat: c.lat + (r() - 0.5) * desvio * 2, lng: c.lng + (r() - 0.5) * desvio * 2 };

    out.push({
      id: `f-${folio}`,
      folio,
      expediente,
      empresa,
      centroTrabajo: c.nombre,
      tecnico: t.nombre,
      zona: c.zona,
      estado,
      ubicacion: c.direccion,
      telefonos: [tel],
      creadoEn: new Date(now.getTime() - minutos * 60_000).toISOString(),
      ubicaciones: { domicilio, terminal, tecnico: posicion },
      textoOriginal: `Expediente: ${expediente}\nFolio: ${folio}\nEmpresa: ${empresa}\nCentro de trabajo: ${c.nombre}\nTel: ${tel}\nUbicación: ${c.direccion}\nReporte: ${problema}`,
      cadenaId: 9100 + i,
      tags: [problema, c.nombre],
    });
  }
  return out;
}

const EMPRESAS_SEED: Omit<Empresa, 'id'>[] = [
  { nombre: 'Industrias Rivera S.A. de C.V.', rfc: 'IRI100315KT2', contacto: 'Ing. Patricia Rivera', telefono: '33 1234 5678', activa: true },
  { nombre: 'Comercializadora Delta', rfc: 'CDE090722AB3', contacto: 'Lic. Héctor Navarro', telefono: '33 3611 9087', activa: true },
  { nombre: 'Logística del Pacífico', rfc: 'LPA120508HJ1', contacto: 'Mariana Solís', telefono: '33 4455 2211', activa: true },
  { nombre: 'Alimentos La Sierra', rfc: 'ALS080930QP9', contacto: 'Ramón Cuevas', telefono: '33 2205 7761', activa: true },
  { nombre: 'Aceros Monterrey', rfc: 'AMO050214LL4', contacto: 'Ing. Fernando Garza', telefono: '81 2290 4410', activa: true },
  { nombre: 'Plásticos del Norte', rfc: 'PNO110611RT8', contacto: 'Lucía Treviño', telefono: '81 8800 1234', activa: true },
  { nombre: 'Constructora Ibarra', rfc: 'CIB070125MN6', contacto: 'Arq. Raúl Ibarra', telefono: '55 4410 9923', activa: true },
  { nombre: 'Grupo Textil Anáhuac', rfc: 'GTA130819XZ5', contacto: 'Verónica Pineda', telefono: '55 7812 3340', activa: true },
  { nombre: 'Muebles Ramos', rfc: 'MRA020304CD7', contacto: 'Don Alfredo Ramos', telefono: '33 3123 4455', activa: false },
];

function buildMockEmpresas(): Empresa[] {
  return EMPRESAS_SEED.map((e, i) => ({ ...e, id: `e-${i + 1}` }));
}

const USUARIOS_SEED: Omit<Usuario, 'id'>[] = [
  { nombre: 'Andrea Salas', expediente: 'ADM-0001', correo: 'andrea.salas@dipag.mx', rol: 'admin' as Role, zona: 'Guadalajara', activo: true },
  { nombre: 'Ricardo Núñez', expediente: 'SUP-0007', correo: 'ricardo.nunez@dipag.mx', rol: 'supervisor', zona: 'Guadalajara', activo: true },
  { nombre: 'Mauricio Torres', expediente: 'TEC-0142', correo: 'mauricio.torres@dipag.mx', rol: 'tecnico', zona: 'Guadalajara', activo: true },
  { nombre: 'Daniela Ortiz', expediente: 'TEC-0098', correo: 'daniela.ortiz@dipag.mx', rol: 'tecnico', zona: 'Guadalajara', activo: true },
  { nombre: 'Jorge Prieto', expediente: 'TEC-0211', correo: 'jorge.prieto@dipag.mx', rol: 'tecnico', zona: 'Monterrey', activo: true },
  { nombre: 'Luis Ramírez', expediente: 'TEC-0177', correo: 'luis.ramirez@dipag.mx', rol: 'tecnico', zona: 'Monterrey', activo: true },
  { nombre: 'Sofía Beltrán', expediente: 'TEC-0230', correo: 'sofia.beltran@dipag.mx', rol: 'tecnico', zona: 'Ciudad de México', activo: true },
  { nombre: 'Esteban Cruz', expediente: 'TEC-0119', correo: 'esteban.cruz@dipag.mx', rol: 'tecnico', zona: 'Guadalajara', activo: false },
];

function buildMockUsuarios(): Usuario[] {
  return USUARIOS_SEED.map((u, i) => ({ ...u, id: `u-${i + 1}` }));
}

/* ========================================================================== */
/* api/folios.ts */
/* ========================================================================== */
/**
 * Contrato que consume la UI. Para conectar la API existente basta con
 * ajustar las rutas / el mapeo de campos en `httpFoliosApi`.
 */
interface FoliosApi {
  list(): Promise<Folio[]>;
  create(input: NewFolioInput): Promise<Folio>;
  update(id: string, patch: FolioPatch): Promise<Folio>;
}

const httpFoliosApi: FoliosApi = {
  list: () => request<Folio[]>('/folios'),
  create: (input) => request<Folio>('/folios', { method: 'POST', body: JSON.stringify(input) }),
  update: (id, patch) => request<Folio>(`/folios/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }),
};

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function createMockApi(): FoliosApi {
  const store: Folio[] = buildMockFolios();
  let cadena = 9500;
  return {
    async list() {
      await wait(650);
      return [...store];
    },
    async create(input) {
      await wait(350);
      cadena += 1;
      const { textoOriginal, tags, ...datos } = input;
      const folio: Folio = {
        ...datos,
        id: `f-${input.folio}-${Date.now()}`,
        estado: 'en_proceso',
        creadoEn: new Date().toISOString(),
        ubicaciones: {
          domicilio: { direccion: input.ubicacion || 'Sin dirección', lat: null, lng: null },
          terminal: null,
          tecnico: null,
        },
        textoOriginal,
        cadenaId: cadena,
        tags,
      };
      store.unshift(folio);
      return folio;
    },
    async update(id, patch) {
      await wait(250);
      const i = store.findIndex((f) => f.id === id);
      if (i < 0) throw new Error('Folio no encontrado');
      store[i] = { ...store[i], ...patch };
      return store[i];
    },
  };
}

const foliosApi: FoliosApi = hasApi ? httpFoliosApi : createMockApi();

/* ========================================================================== */
/* api/catalogos.ts */
/* ========================================================================== */
/** CRUD genérico de un catálogo. `update` envía solo los campos modificados. */
interface CatalogoApi<T extends { id: string }, I> {
  list(): Promise<T[]>;
  create(input: I): Promise<T>;
  update(id: string, input: Partial<I>): Promise<T>;
}

function httpCatalogo<T extends { id: string }, I>(ruta: string): CatalogoApi<T, I> {
  return {
    list: () => request<T[]>(ruta),
    create: (input) => request<T>(ruta, { method: 'POST', body: JSON.stringify(input) }),
    update: (id, input) => request<T>(`${ruta}/${id}`, { method: 'PATCH', body: JSON.stringify(input) }),
  };
}

const waitCat = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function mockCatalogo<T extends { id: string }, I>(
  seed: T[],
  toEntity: (input: I, id: string) => T,
  toPatch: (input: Partial<I>) => Partial<T>,
): CatalogoApi<T, I> {
  const store: T[] = [...seed];
  let n = seed.length;
  return {
    async list() {
      await waitCat(450);
      return [...store];
    },
    async create(input) {
      await waitCat(300);
      n += 1;
      const entity = toEntity(input, `n-${n}`);
      store.unshift(entity);
      return entity;
    },
    async update(id, input) {
      await waitCat(300);
      const i = store.findIndex((x) => x.id === id);
      if (i < 0) throw new Error('Registro no encontrado');
      store[i] = { ...store[i], ...toPatch(input) };
      return store[i];
    },
  };
}

/** Rutas del backend (NestJS): `/empresa` y `/usuario`, protegidas con @Roles('admin'). */
const empresasApi: CatalogoApi<Empresa, EmpresaInput> = hasApi
  ? httpCatalogo<Empresa, EmpresaInput>('/empresa')
  : mockCatalogo<Empresa, EmpresaInput>(
      buildMockEmpresas(),
      (input, id) => ({ ...input, id }),
      (input) => input,
    );

const usuariosApi: CatalogoApi<Usuario, UsuarioInput> = hasApi
  ? httpCatalogo<Usuario, UsuarioInput>('/usuario')
  : mockCatalogo<Usuario, UsuarioInput>(
      buildMockUsuarios(),
      (input, id) => {
        const { password, ...datos } = input;
        return { ...datos, id };
      },
      (input) => {
        const { password, ...datos } = input;
        return datos;
      },
    );

/* ========================================================================== */
/* config/nav.ts */
/* ========================================================================== */
interface NavItem {
  view: View;
  label: Record<Role, string>;
  icon: LucideIcon;
  roles: Role[];
  group: 'Operación' | 'Administración';
}

/** Navegación por rol. Añadir un módulo = añadir un elemento aquí y su vista en App.tsx. */
const NAV_ITEMS: NavItem[] = [
  {
    view: 'operativo',
    label: { admin: 'Dashboard', supervisor: 'Dashboard', tecnico: 'Dashboard' },
    icon: Activity,
    roles: ['admin', 'supervisor'],
    group: 'Operación',
  },
  {
    view: 'folios',
    label: { admin: 'Folios', supervisor: 'Folios', tecnico: 'Mis folios' },
    icon: LayoutDashboard,
    roles: ['admin', 'supervisor', 'tecnico'],
    group: 'Operación',
  },
  {
    view: 'ingesta',
    label: { admin: 'Captura de folios', supervisor: 'Captura de folios', tecnico: 'Captura de folios' },
    icon: ClipboardPaste,
    roles: ['admin', 'supervisor', 'tecnico'],
    group: 'Operación',
  },
  {
    view: 'reportes',
    label: { admin: 'Reportes', supervisor: 'Reportes', tecnico: 'Reportes' },
    icon: Network,
    roles: ['admin', 'supervisor'],
    group: 'Operación',
  },
  {
    view: 'empresas',
    label: { admin: 'Empresas', supervisor: 'Empresas', tecnico: 'Empresas' },
    icon: Building2,
    roles: ['admin'],
    group: 'Administración',
  },
  {
    view: 'usuarios',
    label: { admin: 'Usuarios y técnicos', supervisor: 'Usuarios y técnicos', tecnico: 'Usuarios y técnicos' },
    icon: UserCog,
    roles: ['admin'],
    group: 'Administración',
  },
];

/* ========================================================================== */
/* context/SessionContext.tsx */
/* ========================================================================== */
/**
 * Sesión del usuario. En producción `user` debe venir de la autenticación existente;
 * `setRole` solo se expone para poder revisar la UI de cada rol durante el desarrollo.
 */
const USERS: Record<Role, User> = {
  admin: { id: 'u-1', nombre: 'Andrea Salas', role: 'admin' },
  supervisor: { id: 'u-2', nombre: 'Ricardo Núñez', role: 'supervisor' },
  tecnico: { id: 'u-3', nombre: 'Mauricio Torres', role: 'tecnico' },
};

interface SessionValue {
  user: User;
  setRole: (role: Role) => void;
}

const SessionContext = createContext<SessionValue | null>(null);

function SessionProvider({ initialRole = 'supervisor', children }: { initialRole?: Role; children: ReactNode }) {
  const [role, setRole] = useState<Role>(initialRole);
  const value = useMemo<SessionValue>(() => ({ user: USERS[role], setRole }), [role]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

function useSession(): SessionValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession debe usarse dentro de <SessionProvider>');
  return ctx;
}

/* ========================================================================== */
/* hooks/useFolios.ts */
/* ========================================================================== */
function useFolios() {
  const [folios, setFolios] = useState<Folio[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setFolios(await foliosApi.list());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudieron cargar los folios');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const create = useCallback(async (input: NewFolioInput) => {
    const created = await foliosApi.create(input);
    setFolios((prev) => [created, ...prev]);
    return created;
  }, []);

  const update = useCallback(async (id: string, patch: FolioPatch) => {
    const updated = await foliosApi.update(id, patch);
    setFolios((prev) => prev.map((f) => (f.id === id ? { ...f, ...updated } : f)));
  }, []);

  return { folios, loading, error, reload: load, create, update };
}

/* ========================================================================== */
/* hooks/useCatalogo.ts */
/* ========================================================================== */
function useCatalogo<T extends { id: string }, I>(api: CatalogoApi<T, I>) {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await api.list());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cargar el catálogo');
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  const create = useCallback(
    async (input: I) => {
      const created = await api.create(input);
      setItems((prev) => [created, ...prev]);
      return created;
    },
    [api],
  );

  const update = useCallback(
    async (id: string, input: Partial<I>) => {
      const updated = await api.update(id, input);
      setItems((prev) => prev.map((x) => (x.id === id ? updated : x)));
      return updated;
    },
    [api],
  );

  return { items, loading, error, reload: load, create, update };
}

/* ========================================================================== */
/* components/ui/Badge.tsx */
/* ========================================================================== */
type Tone = 'neutral' | 'amber' | 'emerald' | 'rose' | 'blue';

const TONES: Record<Tone, string> = {
  neutral: 'bg-slate-100 text-slate-600 border-slate-200',
  amber: 'bg-amber-50 text-amber-700 border-amber-200',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  rose: 'bg-rose-50 text-rose-700 border-rose-200',
  blue: 'bg-blue-50 text-blue-800 border-blue-200',
};

interface BadgeProps {
  tone?: Tone;
  dot?: boolean;
  children: ReactNode;
  className?: string;
}

function Badge({ tone = 'neutral', dot = false, children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-semibold',
        TONES[tone],
        className,
      )}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" aria-hidden="true" />}
      {children}
    </span>
  );
}

const STATUS_TONE: Record<FolioStatus, Tone> = {
  en_proceso: 'amber',
  finalizado: 'emerald',
  fuera_de_zona: 'rose',
};

function StatusBadge({ status }: { status: FolioStatus }) {
  return (
    <Badge tone={STATUS_TONE[status]} dot>
      {STATUS_LABEL[status]}
    </Badge>
  );
}

/* ========================================================================== */
/* components/ui/Button.tsx */
/* ========================================================================== */
type Variant = 'primary' | 'secondary' | 'ghost';
type Size = 'sm' | 'md';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-slate-900 text-white hover:bg-slate-800 disabled:bg-slate-300 border border-transparent',
  secondary: 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 disabled:text-slate-400',
  ghost: 'bg-transparent text-slate-600 border border-transparent hover:bg-slate-100 hover:text-slate-900',
};

const SIZES: Record<Size, string> = {
  sm: 'h-8 px-2.5 text-xs gap-1.5',
  md: 'h-9 px-3.5 text-sm gap-2',
};

const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', className, type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-md font-semibold',
        'transition-colors duration-150 ease-out disabled:cursor-not-allowed',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    />
  );
});

/* ========================================================================== */
/* components/ui/Skeleton.tsx */
/* ========================================================================== */
function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-md bg-slate-200/70', className)} aria-hidden="true" />;
}

/* ========================================================================== */
/* components/ui/KpiCard.tsx */
/* ========================================================================== */
type KpiTone = 'neutral' | 'amber' | 'emerald' | 'rose';

const ICON_TONE: Record<KpiTone, string> = {
  neutral: 'bg-slate-100 text-slate-600',
  amber: 'bg-amber-50 text-amber-700',
  emerald: 'bg-emerald-50 text-emerald-700',
  rose: 'bg-rose-50 text-rose-700',
};

interface KpiCardProps {
  label: string;
  value: number;
  hint: string;
  icon: LucideIcon;
  tone?: KpiTone;
  loading?: boolean;
}

function KpiCard({ label, value, hint, icon: Icon, tone = 'neutral', loading }: KpiCardProps) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs uppercase tracking-wider text-slate-500">{label}</span>
        <span className={cn('flex h-7 w-7 items-center justify-center rounded-md', ICON_TONE[tone])}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      {loading ? (
        <>
          <Skeleton className="mt-3 h-8 w-16" />
          <Skeleton className="mt-2 h-3.5 w-32" />
        </>
      ) : (
        <>
          <div className="mt-2 text-3xl font-semibold tabular-nums leading-none text-slate-900">{value}</div>
          <p className="mt-2 text-xs text-slate-500">{hint}</p>
        </>
      )}
    </div>
  );
}

/* ========================================================================== */
/* components/ui/Chip.tsx */
/* ========================================================================== */
interface ChipProps {
  label: string;
  /** Chip de selección: marcado / sin marcar. */
  selected?: boolean;
  /** Chip de sugerencia: borde punteado y signo +, al pulsarlo se aplica. */
  suggestion?: boolean;
  count?: number;
  onClick: () => void;
}

function Chip({ label, selected = false, suggestion = false, count, onClick }: ChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={suggestion ? undefined : selected}
      className={cn(
        'inline-flex h-7 max-w-full items-center gap-1.5 rounded-md border px-2.5 text-xs font-semibold transition-colors duration-150 ease-out',
        suggestion
          ? 'border-dashed border-slate-300 bg-white text-slate-600 hover:border-slate-400 hover:bg-slate-50'
          : selected
            ? 'border-slate-900 bg-slate-900 text-white'
            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50',
      )}
    >
      {suggestion && <Plus className="h-3 w-3 shrink-0" aria-hidden="true" />}
      {!suggestion && selected && <Check className="h-3 w-3 shrink-0" aria-hidden="true" />}
      <span className="truncate">{label}</span>
      {count !== undefined && (
        <span className={cn('tabular-nums', selected && !suggestion ? 'text-slate-300' : 'text-slate-400')}>{count}</span>
      )}
    </button>
  );
}

/* ========================================================================== */
/* components/ui/Dropdown.tsx */
/* ========================================================================== */
interface DropdownProps {
  renderTrigger: (args: { open: boolean; toggle: () => void }) => ReactNode;
  children: (close: () => void) => ReactNode;
  align?: 'left' | 'right';
  className?: string;
}

function Dropdown({ renderTrigger, children, align = 'right', className }: DropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  const toggle = useCallback(() => setOpen((o) => !o), []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      {renderTrigger({ open, toggle })}
      {open && (
        <div
          role="menu"
          className={cn(
            'absolute z-30 mt-1.5 min-w-[11rem] rounded-lg border border-slate-200 bg-white p-1',
            align === 'right' ? 'right-0' : 'left-0',
            className,
          )}
        >
          {children(close)}
        </div>
      )}
    </div>
  );
}

interface MenuItemProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
}

function MenuItem({ active, className, ...props }: MenuItemProps) {
  return (
    <button
      type="button"
      role="menuitem"
      className={cn(
        'flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sm transition-colors duration-150 ease-out hover:bg-slate-50',
        active ? 'font-semibold text-slate-900' : 'text-slate-700',
        className,
      )}
      {...props}
    />
  );
}

/* ========================================================================== */
/* components/ui/Pagination.tsx */
/* ========================================================================== */
interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
}

function Pagination({ page, pageSize, total, onPage }: PaginationProps) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);

  return (
    <div className="flex items-center justify-between gap-3 border-t border-slate-200 px-4 py-2.5">
      <p className="text-xs text-slate-500">
        <span className="tabular-nums">
          {from}–{to}
        </span>{' '}
        de <span className="tabular-nums">{total}</span> folios
      </p>
      <div className="flex items-center gap-1.5">
        <span className="mr-1 text-xs tabular-nums text-slate-500">
          Página {page} de {pages}
        </span>
        <Button size="sm" aria-label="Página anterior" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Button size="sm" aria-label="Página siguiente" disabled={page >= pages} onClick={() => onPage(page + 1)}>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* components/ui/Toast.tsx */
/* ========================================================================== */
interface ToastProps {
  message: string | null;
  onClose: () => void;
}

function Toast({ message, onClose }: ToastProps) {
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(onClose, 3500);
    return () => clearTimeout(t);
  }, [message, onClose]);

  if (!message) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex max-w-sm items-start gap-2.5 rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-700"
    >
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
      <span className="flex-1">{message}</span>
      <button
        type="button"
        onClick={onClose}
        aria-label="Cerrar aviso"
        className="rounded-md p-0.5 text-slate-400 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-700"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

/* ========================================================================== */
/* components/ui/Modal.tsx */
/* ========================================================================== */
interface ModalProps {
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}

function Modal({ title, description, onClose, children, footer }: ModalProps) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/40" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex max-h-[90vh] w-full max-w-lg flex-col rounded-lg border border-slate-200 bg-white"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <h2 id={titleId} className="text-base font-semibold text-slate-900">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex items-center justify-end gap-2 border-t border-slate-200 px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

/* ========================================================================== */
/* components/ui/Drawer.tsx */
/* ========================================================================== */
interface DrawerProps {
  title: ReactNode;
  subtitle?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}

/** Panel lateral derecho (≈640 px). Se cierra con Esc, clic en el fondo o el botón. */
function Drawer({ title, subtitle, onClose, children }: DrawerProps) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setShown(true));
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50">
      <div
        className={cn('absolute inset-0 bg-slate-900/40 transition-opacity duration-200', shown ? 'opacity-100' : 'opacity-0')}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn(
          'absolute inset-y-0 right-0 flex w-full max-w-[640px] flex-col border-l border-slate-200 bg-white transition-transform duration-200 ease-out',
          shown ? 'translate-x-0' : 'translate-x-full',
        )}
      >
        <header className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <h2 id={titleId} className="flex flex-wrap items-center gap-2 text-base font-semibold text-slate-900">{title}</h2>
            {subtitle && <div className="mt-0.5 text-sm text-slate-500">{subtitle}</div>}
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalle"
            className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">{children}</div>
      </aside>
    </div>
  );
}

/* ========================================================================== */
/* components/ui/FormField.tsx */
/* ========================================================================== */
const INPUT_BASE =
  'h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-sm text-slate-900 transition-colors duration-150 placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-800 disabled:bg-slate-50 disabled:text-slate-500';

interface FormFieldProps {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}

function FormField({ id, label, error, hint, children }: FormFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-semibold text-slate-700">{label}</label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1 text-xs text-rose-700">{error}</p>
      ) : (
        hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>
      )}
    </div>
  );
}

/* ========================================================================== */
/* components/layout/Sidebar.tsx */
/* ========================================================================== */
interface SidebarProps {
  collapsed: boolean;
  role: Role;
  userName: string;
  view: View;
  onNavigate: (view: View) => void;
}

const GROUPS: NavItem['group'][] = ['Operación', 'Administración'];

function initials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
}

function Sidebar({ collapsed, role, userName, view, onNavigate }: SidebarProps) {
  return (
    <aside
      className={cn(
        'flex shrink-0 flex-col border-r border-slate-200 bg-white transition-[width] duration-150 ease-out',
        collapsed ? 'w-16' : 'w-60',
      )}
      aria-label="Navegación principal"
    >
      <div className={cn('flex h-14 shrink-0 items-center gap-2.5 border-b border-slate-200', collapsed ? 'justify-center' : 'px-4')}>
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-slate-900 text-sm font-semibold text-white">
          D
        </div>
        {!collapsed && (
          <div className="min-w-0 leading-tight">
            <div className="truncate text-sm font-semibold text-slate-900">DIPAG</div>
            <div className="truncate text-xs text-slate-500">Seguimiento operativo</div>
          </div>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto p-2">
        {GROUPS.map((group) => {
          const items = NAV_ITEMS.filter((i) => i.group === group && i.roles.includes(role));
          if (items.length === 0) return null;
          return (
            <div key={group} className="mb-2">
              {collapsed ? (
                <div className="mx-2 my-2 border-t border-slate-100 first:hidden" />
              ) : (
                <div className="px-2.5 pb-1.5 pt-2 text-xs uppercase tracking-wider text-slate-400">{group}</div>
              )}
              <ul className="space-y-0.5">
                {items.map((item) => {
                  const active = item.view === view;
                  const label = item.label[role];
                  return (
                    <li key={item.view}>
                      <button
                        type="button"
                        onClick={() => onNavigate(item.view)}
                        title={collapsed ? label : undefined}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                          'flex h-9 w-full items-center gap-2.5 rounded-md text-sm transition-colors duration-150 ease-out',
                          collapsed ? 'justify-center' : 'px-2.5',
                          active
                            ? 'bg-slate-100 font-semibold text-slate-900'
                            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
                        )}
                      >
                        <item.icon className={cn('h-4 w-4 shrink-0', active ? 'text-blue-800' : 'text-slate-400')} aria-hidden="true" />
                        {!collapsed && <span className="truncate">{label}</span>}
                        {collapsed && <span className="sr-only">{label}</span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-slate-200 p-2">
        <div className={cn('flex items-center gap-2.5 rounded-md py-1.5', collapsed ? 'justify-center' : 'px-2')}>
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-slate-100 text-xs font-semibold text-slate-700"
            title={collapsed ? `${userName} · ${ROLE_LABEL[role]}` : undefined}
          >
            {initials(userName)}
          </div>
          {!collapsed && (
            <div className="min-w-0 leading-tight">
              <div className="truncate text-sm font-semibold text-slate-900">{userName}</div>
              <div className="truncate text-xs text-slate-500">{ROLE_LABEL[role]}</div>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}

/* ========================================================================== */
/* components/layout/Header.tsx */
/* ========================================================================== */
interface HeaderProps {
  collapsed: boolean;
  onToggleSidebar: () => void;
  breadcrumbs: string[];
  zona: ZonaContext;
  onZona: (zona: ZonaContext) => void;
}

const ROLES: Role[] = ['admin', 'supervisor', 'tecnico'];

function zonaLabel(z: ZonaContext): string {
  return z === 'todas' ? 'Todas las zonas' : z;
}

function Header({ collapsed, onToggleSidebar, breadcrumbs, zona, onZona }: HeaderProps) {
  const { user, setRole } = useSession();
  const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose;

  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-3 border-b border-slate-200 bg-white px-4">
      <button
        type="button"
        onClick={onToggleSidebar}
        aria-label={collapsed ? 'Expandir menú lateral' : 'Colapsar menú lateral'}
        aria-expanded={!collapsed}
        className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-colors duration-150 ease-out hover:bg-slate-100 hover:text-slate-900"
      >
        <ToggleIcon className="h-4 w-4" />
      </button>

      <nav aria-label="Ruta de navegación" className="min-w-0">
        <ol className="flex items-center gap-1.5 text-sm">
          {breadcrumbs.map((crumb, i) => {
            const last = i === breadcrumbs.length - 1;
            return (
              <li key={`${crumb}-${i}`} className={cn('flex items-center gap-1.5', i > 0 && i < breadcrumbs.length - 1 && 'hidden sm:flex')}>
                {i > 0 && <ChevronRight className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />}
                <span className={cn('truncate', last ? 'font-semibold text-slate-900' : 'text-slate-500')} aria-current={last ? 'page' : undefined}>
                  {crumb}
                </span>
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="ml-auto flex items-center gap-2">
        <Dropdown
          renderTrigger={({ open, toggle }) => (
            <button
              type="button"
              onClick={toggle}
              aria-haspopup="menu"
              aria-expanded={open}
              className="flex h-8 items-center gap-2 rounded-md border border-slate-200 bg-white px-2.5 text-sm text-slate-700 transition-colors duration-150 ease-out hover:bg-slate-50"
            >
              <Globe2 className="h-4 w-4 text-slate-400" aria-hidden="true" />
              <span className="hidden sm:inline">{zonaLabel(zona)}</span>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            </button>
          )}
        >
          {(close) => (
            <>
              <div className="px-2.5 pb-1 pt-1.5 text-xs uppercase tracking-wider text-slate-400">Contexto de zona</div>
              {(['todas', ...ZONAS] as ZonaContext[]).map((z) => (
                <MenuItem
                  key={z}
                  active={z === zona}
                  onClick={() => {
                    onZona(z);
                    close();
                  }}
                >
                  <span className="flex-1">{zonaLabel(z)}</span>
                  {z === zona && <Check className="h-4 w-4 text-blue-800" aria-hidden="true" />}
                </MenuItem>
              ))}
            </>
          )}
        </Dropdown>

        <Dropdown
          renderTrigger={({ open, toggle }) => (
            <button
              type="button"
              onClick={toggle}
              aria-haspopup="menu"
              aria-expanded={open}
              aria-label="Perfil"
              className="flex h-8 items-center gap-2 rounded-md border border-slate-200 bg-white pl-1 pr-2 text-sm text-slate-700 transition-colors duration-150 ease-out hover:bg-slate-50"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-900 text-[11px] font-semibold text-white">
                {user.nombre
                  .split(' ')
                  .slice(0, 2)
                  .map((p) => p[0])
                  .join('')}
              </span>
              <span className="hidden sm:inline">{ROLE_LABEL[user.role]}</span>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            </button>
          )}
          className="w-60"
        >
          {(close) => (
            <>
              <div className="border-b border-slate-100 px-2.5 pb-2 pt-1.5">
                <div className="text-sm font-semibold text-slate-900">{user.nombre}</div>
                <div className="text-xs text-slate-500">{ROLE_LABEL[user.role]}</div>
              </div>
              <div className="px-2.5 pb-1 pt-2 text-xs uppercase tracking-wider text-slate-400">Ver como (desarrollo)</div>
              {ROLES.map((r) => (
                <MenuItem
                  key={r}
                  active={r === user.role}
                  onClick={() => {
                    setRole(r);
                    close();
                  }}
                >
                  <span className="flex-1">{ROLE_LABEL[r]}</span>
                  {r === user.role && <Check className="h-4 w-4 text-blue-800" aria-hidden="true" />}
                </MenuItem>
              ))}
            </>
          )}
        </Dropdown>
      </div>
    </header>
  );
}

/* ========================================================================== */
/* components/layout/AppLayout.tsx */
/* ========================================================================== */
interface AppLayoutProps {
  role: Role;
  userName: string;
  view: View;
  onNavigate: (view: View) => void;
  breadcrumbs: string[];
  zona: ZonaContext;
  onZona: (zona: ZonaContext) => void;
  children: ReactNode;
}

const NARROW = '(max-width: 1023px)';

function AppLayout({ role, userName, view, onNavigate, breadcrumbs, zona, onZona, children }: AppLayoutProps) {
  const [collapsed, setCollapsed] = useState(() => window.matchMedia(NARROW).matches);

  useEffect(() => {
    const mq = window.matchMedia(NARROW);
    const onChange = (e: MediaQueryListEvent) => setCollapsed(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return (
    <div className="flex h-full bg-slate-50">
      <Sidebar collapsed={collapsed} role={role} userName={userName} view={view} onNavigate={onNavigate} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          collapsed={collapsed}
          onToggleSidebar={() => setCollapsed((c) => !c)}
          breadcrumbs={breadcrumbs}
          zona={zona}
          onZona={onZona}
        />
        <main className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[1400px] p-4 sm:p-6">{children}</div>
        </main>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* features/dashboard/ExportMenu.tsx */
/* ========================================================================== */
function ExportMenu({ folios, disabled }: { folios: Folio[]; disabled: boolean }) {
  return (
    <Dropdown
      renderTrigger={({ open, toggle }) => (
        <Button size="sm" onClick={toggle} disabled={disabled} aria-haspopup="menu" aria-expanded={open}>
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Exportar
          <ChevronDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
        </Button>
      )}
    >
      {(close) => (
        <>
          <div className="px-2.5 pb-1 pt-1.5 text-xs text-slate-500">
            <span className="tabular-nums">{folios.length}</span> folios del filtro actual
          </div>
          <MenuItem onClick={() => { exportPdf(folios); close(); }}>
            <FileText className="h-4 w-4 text-slate-400" aria-hidden="true" /> PDF
          </MenuItem>
          <MenuItem onClick={() => { exportExcel(folios); close(); }}>
            <FileSpreadsheet className="h-4 w-4 text-slate-400" aria-hidden="true" /> Excel
          </MenuItem>
          <MenuItem onClick={() => { exportCsv(folios); close(); }}>
            <Table className="h-4 w-4 text-slate-400" aria-hidden="true" /> CSV
          </MenuItem>
        </>
      )}
    </Dropdown>
  );
}

/* ========================================================================== */
/* features/dashboard/FoliosTable.tsx */
/* ========================================================================== */
interface FoliosTableProps {
  rows: Folio[];
  loading: boolean;
  pageSize: number;
  showTecnico: boolean;
  /** Si se define, las filas son clicables y abren el detalle del folio. */
  onSelect?: (folio: Folio) => void;
}

const TH = 'h-9 whitespace-nowrap px-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-500';
const TD = 'whitespace-nowrap px-4 py-2.5';

function FoliosTable({ rows, loading, pageSize, showTecnico, onSelect }: FoliosTableProps) {
  const cols = showTecnico ? 6 : 5;

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[820px] border-collapse text-sm">
        <thead className="border-b border-slate-200 bg-slate-50/60">
          <tr>
            <th scope="col" className={TH}>Folio</th>
            <th scope="col" className={TH}>Expediente</th>
            <th scope="col" className={TH}>Empresa · Centro</th>
            {showTecnico && <th scope="col" className={TH}>Técnico</th>}
            <th scope="col" className={TH}>Estado</th>
            <th scope="col" className={`${TH} text-right`}>Registro</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {loading &&
            Array.from({ length: pageSize }).map((_, i) => (
              <tr key={i}>
                {Array.from({ length: cols }).map((__, j) => (
                  <td key={j} className={TD}>
                    <Skeleton className={j === 2 ? 'h-4 w-48' : 'h-4 w-24'} />
                  </td>
                ))}
              </tr>
            ))}

          {!loading &&
            rows.map((f) => (
              <tr
                key={f.id}
                onClick={onSelect ? () => onSelect(f) : undefined}
                onKeyDown={
                  onSelect
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelect(f);
                        }
                      }
                    : undefined
                }
                tabIndex={onSelect ? 0 : undefined}
                aria-label={onSelect ? `Ver detalle del folio ${f.folio}` : undefined}
                className={`transition-colors duration-150 ease-out hover:bg-slate-50 ${onSelect ? 'cursor-pointer focus:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-800' : ''}`}
              >
                <td className={`${TD} font-mono font-semibold tabular-nums text-slate-900`}>{f.folio}</td>
                <td className={`${TD} font-mono tabular-nums text-slate-600`}>{f.expediente}</td>
                <td className={`${TD} max-w-[320px]`}>
                  <div className="truncate font-semibold text-slate-900">{f.empresa}</div>
                  <div className="flex items-center gap-1 truncate text-xs text-slate-500">
                    <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">{f.centroTrabajo} · {f.zona}</span>
                  </div>
                </td>
                {showTecnico && <td className={`${TD} text-slate-700`}>{f.tecnico}</td>}
                <td className={TD}>
                  <StatusBadge status={f.estado} />
                </td>
                <td className={`${TD} text-right tabular-nums text-slate-500`}>{formatDateTime(f.creadoEn)}</td>
              </tr>
            ))}
        </tbody>
      </table>

      {!loading && rows.length === 0 && (
        <div className="flex flex-col items-center gap-2 px-4 py-14 text-center">
          <SearchX className="h-6 w-6 text-slate-300" aria-hidden="true" />
          <p className="text-sm font-semibold text-slate-900">Sin folios para este filtro</p>
          <p className="text-xs text-slate-500">Ajusta la búsqueda, el estado o la zona seleccionada.</p>
        </div>
      )}
    </div>
  );
}

/* ========================================================================== */
/* features/dashboard/Dashboard.tsx */
/* ========================================================================== */
interface DashboardProps {
  folios: Folio[];
  loading: boolean;
  error: string | null;
  role: Role;
  onReload: () => void;
  onSelect: (folio: Folio) => void;
}

const PAGE_SIZE = 8;
type StatusFilter = 'todos' | FolioStatus;
const STATUSES: FolioStatus[] = ['en_proceso', 'finalizado', 'fuera_de_zona'];

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

function Dashboard({ folios, loading, error, role, onReload, onSelect }: DashboardProps) {
  const [status, setStatus] = useState<StatusFilter>('todos');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const isTech = role === 'tecnico';

  const kpis = useMemo(
    () => ({
      hoy: folios.filter((f) => isToday(f.creadoEn)).length,
      enProceso: folios.filter((f) => f.estado === 'en_proceso').length,
      finalizadosHoy: folios.filter((f) => f.estado === 'finalizado' && isToday(f.creadoEn)).length,
      alertas: folios.filter((f) => f.estado === 'fuera_de_zona').length,
    }),
    [folios],
  );

  const counts = useMemo(() => {
    const c: Record<StatusFilter, number> = { todos: folios.length, en_proceso: 0, finalizado: 0, fuera_de_zona: 0 };
    for (const f of folios) c[f.estado] += 1;
    return c;
  }, [folios]);

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    return folios.filter((f) => {
      if (status !== 'todos' && f.estado !== status) return false;
      if (!q) return true;
      return normalize(`${f.folio} ${f.expediente} ${f.empresa} ${f.centroTrabajo} ${f.tecnico}`).includes(q);
    });
  }, [folios, status, query]);

  const lastPage = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, lastPage);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold leading-tight text-slate-900">
            {isTech ? 'Mis folios' : 'Folios registrados'}
          </h1>
          <p className="text-sm text-slate-500">{formatLongDate()}</p>
        </div>
        <Button size="sm" onClick={onReload} disabled={loading}>
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          Actualizar
        </Button>
      </div>

      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="flex-1">{error}</span>
          <Button size="sm" onClick={onReload}>Reintentar</Button>
        </div>
      )}

      <section aria-label="Indicadores" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Folios hoy" value={kpis.hoy} hint="Capturados desde las 00:00" icon={FileStack} loading={loading} />
        <KpiCard label="En proceso" value={kpis.enProceso} hint="Pendientes de cierre en campo" icon={Clock} tone="amber" loading={loading} />
        <KpiCard label="Finalizados" value={kpis.finalizadosHoy} hint="Cerrados el día de hoy" icon={CheckCircle2} tone="emerald" loading={loading} />
        <KpiCard label="Alertas de geolocalización" value={kpis.alertas} hint="Folios fuera de la zona asignada" icon={AlertTriangle} tone="rose" loading={loading} />
      </section>

      <section className="rounded-lg border border-slate-200 bg-white" aria-label="Folios recientes">
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 p-3">
          <div className="relative w-full sm:w-72">
            <label htmlFor="buscar-folios" className="sr-only">Buscar folios</label>
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              id="buscar-folios"
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Buscar folio, expediente, empresa…"
              className="h-8 w-full rounded-md border border-slate-200 bg-white pl-8 pr-2.5 text-sm text-slate-900 transition-colors duration-150 placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-800"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtrar por estado">
            <Chip label="Todos" count={counts.todos} selected={status === 'todos'} onClick={() => { setStatus('todos'); setPage(1); }} />
            {STATUSES.map((s) => (
              <Chip key={s} label={STATUS_LABEL[s]} count={counts[s]} selected={status === s} onClick={() => { setStatus(s); setPage(1); }} />
            ))}
          </div>

          <div className="ml-auto">
            <ExportMenu folios={filtered} disabled={loading || filtered.length === 0} />
          </div>
        </div>

        <FoliosTable rows={pageRows} loading={loading} pageSize={PAGE_SIZE} showTecnico={!isTech} onSelect={onSelect} />

        {!loading && filtered.length > 0 && (
          <Pagination page={safePage} pageSize={PAGE_SIZE} total={filtered.length} onPage={setPage} />
        )}
      </section>
    </div>
  );
}

/* ========================================================================== */
/* features/dashboard/DashboardOperativo.tsx */
/* ========================================================================== */
/* ---- Datos de demostración del panel operativo (se usan solo si API_URL está vacío) ---- */
const DEMO_DASHBOARD: DashboardData = {
  estadisticas: { totalFolios: 248, foliosProceso: 37, foliosFinalizados: 196, alertasZona: 15 },
  centros: [
    { centro_trabajo: 'Planta Zapopan', total: 64 },
    { centro_trabajo: 'Bodega Tlaquepaque', total: 51 },
    { centro_trabajo: 'Planta Apodaca', total: 43 },
    { centro_trabajo: 'Nave San Nicolás', total: 38 },
    { centro_trabajo: 'Obra Polanco', total: 29 },
    { centro_trabajo: 'Sucursal Centro', total: 23 },
  ],
  ultimos: [
    { id: 1, folio: '784512', usuario: { nombre: 'Mauricio Torres', expediente: 'TEC-0142' }, empresa: { nombre: 'Industrias Rivera S.A. de C.V.' }, centro_trabajo: 'Planta Zapopan', tipo_problema: 'Falla en equipo de bombeo', estado: 'proceso' },
    { id: 2, folio: '784498', usuario: { nombre: 'Daniela Ortiz', expediente: 'TEC-0098' }, empresa: { nombre: 'Logística del Pacífico' }, centro_trabajo: 'Bodega Tlaquepaque', tipo_problema: 'Daño en estructura de racks', estado: 'finalizado' },
    { id: 3, folio: '784471', usuario: { nombre: 'Jorge Prieto', expediente: 'TEC-0211' }, empresa: { nombre: 'Aceros Monterrey' }, centro_trabajo: 'Nave San Nicolás', tipo_problema: 'Corto circuito en tablero', estado: 'alerta' },
    { id: 4, folio: '784460', usuario: { nombre: 'Mauricio Torres', expediente: 'TEC-0142' }, empresa: { nombre: 'Comercializadora Delta' }, centro_trabajo: 'Sucursal Centro', tipo_problema: 'Inundación en bodega', estado: 'finalizado' },
    { id: 5, folio: '784447', usuario: { nombre: 'Daniela Ortiz', expediente: 'TEC-0098' }, empresa: { nombre: 'Grupo Textil Anáhuac' }, centro_trabajo: 'Planta Iztapalapa', tipo_problema: 'Incendio en almacén', estado: 'proceso' },
    { id: 6, folio: '784432', usuario: { nombre: 'Mauricio Torres', expediente: 'TEC-0142' }, empresa: { nombre: 'Industrias Rivera S.A. de C.V.' }, centro_trabajo: 'Almacén El Salto', tipo_problema: 'Robo de mercancía', estado: 'uso_app' },
    { id: 7, folio: '784419', usuario: { nombre: 'Jorge Prieto', expediente: 'TEC-0211' }, empresa: { nombre: 'Plásticos del Norte' }, centro_trabajo: 'Planta Apodaca', tipo_problema: 'Daño por viento', estado: 'proceso' },
    { id: 8, folio: '784401', usuario: { nombre: 'Daniela Ortiz', expediente: 'TEC-0098' }, empresa: { nombre: 'Alimentos La Sierra' }, centro_trabajo: 'Planta Tlajomulco', tipo_problema: 'Falla eléctrica', estado: 'finalizado' },
  ],
  tecnicos: [
    { nombre: 'Mauricio Torres', expediente: 'TEC-0142', folios_atendidos: 58 },
    { nombre: 'Daniela Ortiz', expediente: 'TEC-0098', folios_atendidos: 51 },
    { nombre: 'Jorge Prieto', expediente: 'TEC-0211', folios_atendidos: 44 },
    { nombre: 'Luis Ramírez', expediente: 'TEC-0177', folios_atendidos: 37 },
  ],
};

/* -------------------------------------------------------------------------- */
/*  Configuración                                                              */
/* -------------------------------------------------------------------------- */

const TOKEN_KEY = 'token';
const LIMITE_ULTIMOS = 8;
const MAX_CENTROS = 6;
const LIMITE_TOP = 4;

/* -------------------------------------------------------------------------- */
/*  DTOs de la API (NestJS)                                                    */
/* -------------------------------------------------------------------------- */

/** El backend puede devolver conteos como string (COUNT de SQL), por eso se acepta ambos. */
type Numerico = number | string;

interface FoliosPorCentroDto {
  centro_trabajo: string;
  total: Numerico;
}

interface UsuarioFolioDto {
  nombre: string;
  expediente: string;
}

interface EmpresaFolioDto {
  nombre: string;
}

type EstadoFolio = 'proceso' | 'finalizado' | 'alerta' | 'uso_app';

interface UltimoFolioDto {
  id: number | string;
  folio?: string | null;
  centro_trabajo?: string | null;
  tipo_problema?: string | null;
  estado: EstadoFolio | string;
  /** true = la app reportó actividad del técnico; false = sin señal. Si no viene, se simula. */
  deteccion_app?: boolean | null;
  usuario?: UsuarioFolioDto | null;
  empresa?: EmpresaFolioDto | null;
}

interface EstadisticasDto {
  totalFolios: Numerico;
  foliosProceso: Numerico;
  foliosFinalizados: Numerico;
  alertasZona: Numerico;
}

interface TopTecnicoDto {
  nombre: string;
  expediente: string;
  folios_atendidos: Numerico;
}

interface DashboardData {
  estadisticas: EstadisticasDto;
  centros: FoliosPorCentroDto[];
  ultimos: UltimoFolioDto[];
  tecnicos: TopTecnicoDto[];
}

type TipoExportacion = 'pdf' | 'excel' | 'csv';

/* -------------------------------------------------------------------------- */
/*  Cliente HTTP                                                               */
/* -------------------------------------------------------------------------- */

function opAuthHeaders(): Record<string, string> {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

function mensajeHttp(status: number): string {
  if (status === 401) return 'Tu sesión expiró. Inicia sesión de nuevo.';
  if (status === 403) return 'No tienes permisos para ver esta información.';
  return `El servidor respondió con error ${status}.`;
}

async function getJson<T>(base: string, ruta: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`${base}${ruta}`, { headers: { Accept: 'application/json', ...opAuthHeaders() }, signal });
  if (!res.ok) throw new Error(mensajeHttp(res.status));
  return (await res.json()) as T;
}

const num = (v: Numerico | null | undefined): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

function nombreDeArchivo(res: Response, respaldo: string): string {
  const cd = res.headers.get('Content-Disposition') ?? '';
  const m = cd.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
  return m ? decodeURIComponent(m[1]) : respaldo;
}

/** Descarga un archivo binario del backend usando Blob + URL.createObjectURL. */
async function descargarArchivo(base: string, ruta: string, respaldo: string): Promise<void> {
  const res = await fetch(`${base}${ruta}`, { headers: opAuthHeaders() });
  if (!res.ok) throw new Error(mensajeHttp(res.status));
  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombreDeArchivo(res, respaldo);
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
}

const EXPORTACIONES: Record<TipoExportacion, { etiqueta: string; ruta: string; ext: string; icono: LucideIcon }> = {
  pdf: { etiqueta: 'PDF', ruta: '/reportes/exportar-pdf', ext: 'pdf', icono: FileText },
  excel: { etiqueta: 'Excel', ruta: '/reportes/exportar/excel', ext: 'xlsx', icono: FileSpreadsheet },
  csv: { etiqueta: 'CSV', ruta: '/reportes/exportar-csv', ext: 'csv', icono: Table },
};

/* -------------------------------------------------------------------------- */
/*  Presentación                                                               */
/* -------------------------------------------------------------------------- */

type OpTono = 'neutral' | 'amber' | 'emerald' | 'rose';

const OP_TONOS: Record<OpTono, string> = {
  neutral: 'bg-slate-100 text-slate-600 border-slate-200',
  amber: 'bg-amber-50 text-amber-700 border-amber-200',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  rose: 'bg-rose-50 text-rose-700 border-rose-200',
};

const ESTADOS: Record<EstadoFolio, { etiqueta: string; tono: OpTono }> = {
  proceso: { etiqueta: 'En proceso', tono: 'amber' },
  finalizado: { etiqueta: 'Finalizado', tono: 'emerald' },
  alerta: { etiqueta: 'Alerta', tono: 'rose' },
  uso_app: { etiqueta: 'Uso de app', tono: 'rose' },
};

function OpBadge({ tono, punto = false, children }: { tono: OpTono; punto?: boolean; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-semibold ${OP_TONOS[tono]}`}>
      {punto && <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" aria-hidden="true" />}
      {children}
    </span>
  );
}

function EstadoBadge({ estado }: { estado: string }) {
  const def = ESTADOS[estado as EstadoFolio];
  return (
    <OpBadge tono={def?.tono ?? 'neutral'} punto>
      {def?.etiqueta ?? estado}
    </OpBadge>
  );
}

/** Detección de app simulada: usa el dato real si existe; si no, la deriva del estado del folio. */
function deteccionApp(f: UltimoFolioDto): boolean {
  if (typeof f.deteccion_app === 'boolean') return f.deteccion_app;
  return f.estado !== 'uso_app' && f.estado !== 'alerta';
}

function OpSkeleton({ className }: { className: string }) {
  return <div className={`animate-pulse rounded-md bg-slate-200/70 ${className}`} aria-hidden="true" />;
}

interface KpiProps {
  etiqueta: string;
  valor: number;
  detalle: string;
  icono: LucideIcon;
  tono: OpTono;
  cargando: boolean;
}

function Kpi({ etiqueta, valor, detalle, icono: Icono, tono, cargando }: KpiProps) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs uppercase tracking-wider text-slate-500">{etiqueta}</span>
        <span className={`flex h-7 w-7 items-center justify-center rounded-md border ${OP_TONOS[tono]}`}>
          <Icono className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      {cargando ? (
        <>
          <OpSkeleton className="mt-3 h-8 w-20" />
          <OpSkeleton className="mt-2 h-3.5 w-36" />
        </>
      ) : (
        <>
          <div className="mt-2 text-3xl font-semibold leading-none tabular-nums text-slate-900">{valor.toLocaleString('es-MX')}</div>
          <p className="mt-2 text-xs text-slate-500">{detalle}</p>
        </>
      )}
    </div>
  );
}

const BOTON_BASE =
  'inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 text-xs font-semibold transition-colors duration-150 ease-out disabled:cursor-not-allowed';
const FOCO = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-800 focus-visible:ring-offset-1';

/* -------------------------------------------------------------------------- */
/*  Componente                                                                 */
/* -------------------------------------------------------------------------- */

interface DashboardOperativoProps {
  /** URL base de la API REST, p. ej. `http://localhost:3000/api`. */
  apiUrl?: string;
}

function DashboardOperativo({ apiUrl = API_URL }: DashboardOperativoProps) {
  const base = apiUrl.replace(/\/$/, '');
  const [datos, setDatos] = useState<DashboardData | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exportando, setExportando] = useState<TipoExportacion | null>(null);
  const [errorExport, setErrorExport] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const cargar = useCallback(async () => {
    abortRef.current?.abort();
    const ctl = new AbortController();
    abortRef.current = ctl;
    setCargando(true);
    setError(null);
    try {
      if (!base) {
        await new Promise((r) => setTimeout(r, 600));
        if (ctl.signal.aborted) return;
        setDatos(DEMO_DASHBOARD);
        return;
      }
      const [estadisticas, centros, ultimos, tecnicos] = await Promise.all([
        getJson<EstadisticasDto>(base, '/dashboard/estadisticas', ctl.signal),
        getJson<FoliosPorCentroDto[]>(base, '/dashboard/folios-centro-trabajo', ctl.signal),
        getJson<UltimoFolioDto[]>(base, `/dashboard/ultimos-folios?limite=${LIMITE_ULTIMOS}`, ctl.signal),
        getJson<TopTecnicoDto[]>(base, `/dashboard/top-tecnicos?limite=${LIMITE_TOP}`, ctl.signal),
      ]);
      if (ctl.signal.aborted) return;
      setDatos({ estadisticas, centros, ultimos, tecnicos });
    } catch (e) {
      if (ctl.signal.aborted) return;
      setError(e instanceof Error && e.message ? e.message : 'No se pudo cargar el dashboard.');
    } finally {
      if (!ctl.signal.aborted) setCargando(false);
    }
  }, [base]);

  useEffect(() => {
    void cargar();
    return () => abortRef.current?.abort();
  }, [cargar]);

  const exportar = async (tipo: TipoExportacion) => {
    if (exportando) return;
    const { ruta, ext } = EXPORTACIONES[tipo];
    setExportando(tipo);
    setErrorExport(null);
    try {
      if (!base) throw new Error('La exportación necesita la API: define API_URL al inicio del archivo.');
      await descargarArchivo(base, ruta, `reporte-folios-${new Date().toISOString().slice(0, 10)}.${ext}`);
    } catch (e) {
      setErrorExport(e instanceof Error ? e.message : `No se pudo exportar el ${EXPORTACIONES[tipo].etiqueta}.`);
    } finally {
      setExportando(null);
    }
  };

  const est = datos?.estadisticas;
  const total = num(est?.totalFolios);
  const centros = (datos?.centros ?? []).map((c) => ({ nombre: c.centro_trabajo, total: num(c.total) })).sort((a, b) => b.total - a.total);
  const maxCentro = centros.reduce((m, c) => Math.max(m, c.total), 0);

  return (
    <div className="space-y-4">
      {/* Encabezado */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold leading-tight text-slate-900">Panel de supervisión operativa</h1>
          <p className="text-sm text-slate-500">Carga de trabajo, productividad de técnicos y últimos folios registrados.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2" role="toolbar" aria-label="Acciones del panel">
          <button
            type="button"
            onClick={() => void cargar()}
            disabled={cargando}
            className={`${BOTON_BASE} ${FOCO} bg-blue-800 text-white hover:bg-blue-900 disabled:bg-blue-300`}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${cargando ? 'animate-spin' : ''}`} aria-hidden="true" />
            Actualizar
          </button>
          <span className="mx-0.5 hidden h-5 w-px bg-slate-200 sm:block" aria-hidden="true" />
          {(Object.keys(EXPORTACIONES) as TipoExportacion[]).map((tipo) => {
            const { etiqueta, icono: Icono } = EXPORTACIONES[tipo];
            const activo = exportando === tipo;
            return (
              <button
                key={tipo}
                type="button"
                onClick={() => void exportar(tipo)}
                disabled={exportando !== null}
                aria-busy={activo}
                className={`${BOTON_BASE} ${FOCO} border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:text-slate-400`}
              >
                {activo ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Icono className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />}
                {activo ? 'Exportando…' : etiqueta}
              </button>
            );
          })}
        </div>
      </div>

      {(error || errorExport) && (
        <div role="alert" className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="flex-1">{error ?? errorExport}</span>
          {error && (
            <button type="button" onClick={() => void cargar()} className={`${BOTON_BASE} ${FOCO} border border-rose-200 bg-white text-rose-700 hover:bg-rose-50`}>
              Reintentar
            </button>
          )}
        </div>
      )}

      {/* KPIs */}
      <section aria-label="Indicadores" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi etiqueta="Total folios registrados" valor={total} detalle="Acumulado en el sistema" icono={FileStack} tono="neutral" cargando={cargando} />
        <Kpi
          etiqueta="Folios en proceso"
          valor={num(est?.foliosProceso)}
          detalle={total > 0 ? `${Math.round((num(est?.foliosProceso) / total) * 100)}% del total` : 'Sin folios'}
          icono={Clock}
          tono="amber"
          cargando={cargando}
        />
        <Kpi
          etiqueta="Folios finalizados"
          valor={num(est?.foliosFinalizados)}
          detalle={total > 0 ? `${Math.round((num(est?.foliosFinalizados) / total) * 100)}% del total` : 'Sin folios'}
          icono={CheckCircle2}
          tono="emerald"
          cargando={cargando}
        />
        <Kpi etiqueta="Alertas de app y zona" valor={num(est?.alertasZona)} detalle="Uso de app o fuera de zona" icono={AlertTriangle} tono="rose" cargando={cargando} />
      </section>

      {/* Carga por centro + ranking */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <section className="rounded-lg border border-slate-200 bg-white md:col-span-2" aria-label="Carga por centro de trabajo">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Building2 className="h-4 w-4 text-slate-400" aria-hidden="true" />
              Carga por centro de trabajo
            </h2>
            <span className="text-xs text-slate-500">% relativo al centro con más folios</span>
          </div>
          <div className="space-y-2.5 px-4 py-3">
            {cargando &&
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="space-y-1.5">
                  <OpSkeleton className="h-3.5 w-40" />
                  <OpSkeleton className="h-2.5 w-full" />
                </div>
              ))}
            {!cargando && centros.length === 0 && <p className="py-8 text-center text-sm text-slate-500">Aún no hay folios asignados a centros de trabajo.</p>}
            {!cargando &&
              centros.slice(0, MAX_CENTROS).map((c) => {
                const pct = maxCentro > 0 ? Math.round((c.total / maxCentro) * 100) : 0;
                return (
                  <div key={c.nombre}>
                    <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                      <span className="truncate text-slate-700">{c.nombre}</span>
                      <span className="shrink-0 text-xs text-slate-500">
                        <span className="font-mono text-sm font-semibold tabular-nums text-slate-900">{c.total}</span> folios · <span className="tabular-nums">{pct}%</span>
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-md bg-slate-100" role="img" aria-label={`${c.nombre}: ${pct}% respecto al centro con más folios`}>
                      <div className="h-full rounded-md bg-blue-800 transition-[width] duration-150 ease-out" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
          </div>
        </section>

        <section className="rounded-lg border border-slate-200 bg-white" aria-label="Técnicos más productivos">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Trophy className="h-4 w-4 text-slate-400" aria-hidden="true" />
              Técnicos más productivos
            </h2>
          </div>
          <ol className="divide-y divide-slate-100">
            {cargando &&
              Array.from({ length: LIMITE_TOP }).map((_, i) => (
                <li key={i} className="flex items-center gap-3 px-4 py-3">
                  <OpSkeleton className="h-6 w-6" />
                  <div className="flex-1 space-y-1.5">
                    <OpSkeleton className="h-3.5 w-32" />
                    <OpSkeleton className="h-3 w-20" />
                  </div>
                  <OpSkeleton className="h-5 w-10" />
                </li>
              ))}
            {!cargando && (datos?.tecnicos.length ?? 0) === 0 && <li className="px-4 py-10 text-center text-sm text-slate-500">Sin actividad de técnicos todavía.</li>}
            {!cargando &&
              datos?.tecnicos.map((t, i) => (
                <li key={`${t.expediente}-${i}`} className="flex items-center gap-3 px-4 py-2.5 transition-colors duration-150 ease-out hover:bg-slate-50">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 text-xs font-semibold tabular-nums text-slate-600">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-slate-900">{t.nombre}</div>
                    <div className="font-mono text-xs tabular-nums text-slate-500">{t.expediente}</div>
                  </div>
                  <OpBadge tono="emerald">
                    <span className="tabular-nums">{num(t.folios_atendidos)}</span> folios
                  </OpBadge>
                </li>
              ))}
          </ol>
        </section>
      </div>

      {/* Últimos folios */}
      <section className="rounded-lg border border-slate-200 bg-white" aria-label="Últimos folios">
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
          <h2 className="text-sm font-semibold text-slate-900">Últimos folios</h2>
          <span className="text-xs text-slate-500">
            {cargando ? 'Cargando…' : `${datos?.ultimos.length ?? 0} más recientes`}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] border-collapse text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/60">
              <tr>
                {['Folio', 'Técnico', 'Empresa', 'Centro', 'Tipo de problema', 'Estado', 'Detección de app'].map((h) => (
                  <th key={h} scope="col" className="h-9 whitespace-nowrap px-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {cargando &&
                Array.from({ length: LIMITE_ULTIMOS }).map((_, i) => (
                  <tr key={i}>
                    {['w-16', 'w-32', 'w-40', 'w-28', 'w-32', 'w-20', 'w-28'].map((ancho, j) => (
                      <td key={j} className="px-4 py-3">
                        <OpSkeleton className={`h-4 ${ancho}`} />
                      </td>
                    ))}
                  </tr>
                ))}
              {!cargando &&
                datos?.ultimos.map((f) => {
                  const app = deteccionApp(f);
                  return (
                    <tr key={f.id} className="transition-colors duration-150 ease-out hover:bg-slate-50">
                      <td className="whitespace-nowrap px-4 py-2.5 font-mono font-semibold tabular-nums text-slate-900">{f.folio ?? `#${f.id}`}</td>
                      <td className="whitespace-nowrap px-4 py-2.5">
                        <div className="font-semibold text-slate-900">{f.usuario?.nombre ?? 'Sin asignar'}</div>
                        <div className="font-mono text-xs tabular-nums text-slate-500">{f.usuario?.expediente ?? '—'}</div>
                      </td>
                      <td className="max-w-[240px] truncate px-4 py-2.5 text-slate-700">{f.empresa?.nombre ?? '—'}</td>
                      <td className="max-w-[200px] truncate px-4 py-2.5 text-slate-700">{f.centro_trabajo ?? '—'}</td>
                      <td className="max-w-[220px] truncate px-4 py-2.5 text-slate-600">{f.tipo_problema ?? '—'}</td>
                      <td className="whitespace-nowrap px-4 py-2.5">
                        <EstadoBadge estado={f.estado} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5">
                        <OpBadge tono={app ? 'emerald' : 'rose'}>
                          <Smartphone className="h-3 w-3" aria-hidden="true" />
                          {app ? 'App activa' : 'Sin señal de app'}
                        </OpBadge>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
          {!cargando && !error && (datos?.ultimos.length ?? 0) === 0 && (
            <p className="px-4 py-12 text-center text-sm text-slate-500">Todavía no hay folios registrados.</p>
          )}
        </div>
      </section>
    </div>
  );
}

/* ========================================================================== */
/* features/folios/FolioDetalle.tsx */
/* ========================================================================== */
interface FolioDetalleProps {
  folio: Folio;
  onClose: () => void;
  onUpdate: (id: string, patch: FolioPatch) => Promise<void>;
}

const ESTADOS_EDITABLES: Array<{ value: EstadoEditable; label: string }> = [
  { value: 'en_proceso', label: 'En proceso' },
  { value: 'finalizado', label: 'Finalizado' },
];

const LIMITE_KM = 5;

function mapaUrl(u: Ubicacion): string {
  const q = u.lat !== null && u.lng !== null ? `${u.lat},${u.lng}` : u.direccion;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

function UbicacionCard({ titulo, icon: Icon, ubicacion }: { titulo: string; icon: LucideIcon; ubicacion: Ubicacion | null }) {
  return (
    <div className="flex min-w-0 flex-col rounded-lg border border-slate-200 p-3">
      <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        {titulo}
      </div>
      {ubicacion ? (
        <>
          <p className="text-sm font-semibold leading-snug text-slate-900">{ubicacion.direccion}</p>
          <p className="mt-1 font-mono text-xs tabular-nums text-slate-500">
            {ubicacion.lat !== null && ubicacion.lng !== null
              ? `${ubicacion.lat.toFixed(5)}, ${ubicacion.lng.toFixed(5)}`
              : 'Sin coordenadas'}
          </p>
          <a
            href={mapaUrl(ubicacion)}
            target="_blank"
            rel="noreferrer"
            className="mt-auto inline-flex items-center gap-1 pt-2 text-xs font-semibold text-blue-800 hover:underline"
          >
            Ver en mapa <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        </>
      ) : (
        <p className="text-sm text-slate-400">Sin registro</p>
      )}
    </div>
  );
}

function FolioDetalle({ folio, onClose, onUpdate }: FolioDetalleProps) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nuevoTag, setNuevoTag] = useState('');
  const [copiado, setCopiado] = useState(false);

  const { domicilio, terminal, tecnico } = folio.ubicaciones;
  const dist = distanciaKm(tecnico, domicilio);
  const lejos = dist !== null && dist > LIMITE_KM;

  const guardar = async (patch: FolioPatch) => {
    setSaving(true);
    setError(null);
    try {
      await onUpdate(folio.id, patch);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar el cambio.');
    } finally {
      setSaving(false);
    }
  };

  const agregarTag = (e: FormEvent) => {
    e.preventDefault();
    const t = nuevoTag.trim();
    if (!t || folio.tags.some((x) => x.toLowerCase() === t.toLowerCase())) {
      setNuevoTag('');
      return;
    }
    setNuevoTag('');
    void guardar({ tags: [...folio.tags, t] });
  };

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(folio.textoOriginal);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1500);
    } catch {
      setCopiado(false);
    }
  };

  return (
    <Drawer
      onClose={onClose}
      title={
        <>
          <span>Folio <span className="font-mono tabular-nums">{folio.folio}</span></span>
          <StatusBadge status={folio.estado} />
        </>
      }
      subtitle={`${folio.empresa} · ${folio.centroTrabajo}`}
    >
      <section aria-label="Datos generales">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
          <div>
            <dt className="text-xs text-slate-500">Expediente</dt>
            <dd className="font-mono tabular-nums text-slate-900">{folio.expediente}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Registro</dt>
            <dd className="tabular-nums text-slate-900">{formatDateTime(folio.creadoEn)}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Técnico</dt>
            <dd className="text-slate-900">{folio.tecnico}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Zona</dt>
            <dd className="text-slate-900">{folio.zona}</dd>
          </div>
          <div className="col-span-2">
            <dt className="text-xs text-slate-500">Teléfonos</dt>
            <dd className="font-mono tabular-nums text-slate-900">{folio.telefonos.length ? folio.telefonos.join(' · ') : '—'}</dd>
          </div>
        </dl>
      </section>

      <section aria-label="Ubicaciones">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900">Ubicaciones</h3>
          {dist !== null && (
            <Badge tone={lejos ? 'rose' : 'emerald'}>
              Técnico a {dist.toFixed(1)} km del domicilio
            </Badge>
          )}
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <UbicacionCard titulo="Domicilio" icon={Home} ubicacion={domicilio} />
          <UbicacionCard titulo="Terminal" icon={Smartphone} ubicacion={terminal} />
          <UbicacionCard titulo="Técnico" icon={LocateFixed} ubicacion={tecnico} />
        </div>
      </section>

      <section aria-label="Estado">
        <h3 className="mb-2 text-sm font-semibold text-slate-900">Estado del folio</h3>
        {folio.estado === 'fuera_de_zona' && (
          <p className="mb-2 text-xs text-rose-700">
            Este folio tiene una alerta de geolocalización. Al cambiar el estado se registra como atendido.
          </p>
        )}
        <div role="group" aria-label="Cambiar estado" className="inline-flex rounded-md border border-slate-200 p-0.5">
          {ESTADOS_EDITABLES.map((s) => {
            const activo = folio.estado === s.value;
            return (
              <button
                key={s.value}
                type="button"
                disabled={saving}
                aria-pressed={activo}
                onClick={() => !activo && void guardar({ estado: s.value })}
                className={cn(
                  'h-8 rounded px-3 text-xs font-semibold transition-colors duration-150',
                  activo ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100',
                  saving && 'cursor-wait opacity-70',
                )}
              >
                {s.label}
              </button>
            );
          })}
        </div>
        {saving && <span className="ml-2 text-xs text-slate-500">Guardando…</span>}
        {error && <p role="alert" className="mt-2 text-xs text-rose-700">{error}</p>}
      </section>

      <section aria-label="Etiquetas">
        <h3 className="mb-2 text-sm font-semibold text-slate-900">Etiquetas <span className="font-normal text-slate-400">· campo_memoria</span></h3>
        <div className="flex flex-wrap items-center gap-1.5">
          {folio.tags.length === 0 && <span className="text-xs text-slate-400">Sin etiquetas</span>}
          {folio.tags.map((t) => (
            <span key={t} className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-slate-50 pl-2.5 pr-1 text-xs font-semibold text-slate-700">
              {t}
              <button
                type="button"
                disabled={saving}
                onClick={() => void guardar({ tags: folio.tags.filter((x) => x !== t) })}
                aria-label={`Quitar etiqueta ${t}`}
                className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
        <form onSubmit={agregarTag} className="mt-2 flex gap-2">
          <label htmlFor="nuevo-tag" className="sr-only">Nueva etiqueta</label>
          <input
            id="nuevo-tag"
            value={nuevoTag}
            onChange={(e) => setNuevoTag(e.target.value)}
            placeholder="Agregar etiqueta…"
            className="h-8 w-56 rounded-md border border-slate-200 bg-white px-2.5 text-sm placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-800"
          />
          <button
            type="submit"
            disabled={saving || !nuevoTag.trim()}
            className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:text-slate-400"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Agregar
          </button>
        </form>
      </section>

      <section aria-label="Texto original">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
            <FileText className="h-4 w-4 text-slate-400" aria-hidden="true" />
            Texto original
          </h3>
          <div className="flex items-center gap-2">
            <Badge tone="blue" className="font-mono">cadenas_texto #{folio.cadenaId}</Badge>
            <button
              type="button"
              onClick={() => void copiar()}
              className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              {copiado ? <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
              {copiado ? 'Copiado' : 'Copiar'}
            </button>
          </div>
        </div>
        <pre className="max-h-56 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs leading-relaxed text-slate-700">
          {folio.textoOriginal || 'Sin texto original registrado.'}
        </pre>
      </section>
    </Drawer>
  );
}

/* ========================================================================== */
/* features/reportes/ReportesPage.tsx */
/* ========================================================================== */
interface ReportesPageProps {
  folios: Folio[];
  loading: boolean;
  onSelect: (folio: Folio) => void;
}

type PeriodoRep = 'hoy' | 'todo';

/** Niveles del drill-down. El último (folios) se muestra con la tabla de detalle. */
const NIVELES_REP: Array<{ campo: CampoAgrupacion; titulo: string; singular: string }> = [
  { campo: 'centroTrabajo', titulo: 'Centros de trabajo', singular: 'Centro de trabajo' },
  { campo: 'empresa', titulo: 'Empresas', singular: 'Empresa' },
  { campo: 'tecnico', titulo: 'Técnicos', singular: 'Técnico' },
];
const REP_PAGE_SIZE = 8;

const TH_REP = 'h-9 whitespace-nowrap px-4 text-xs font-semibold uppercase tracking-wider text-slate-500';

function ReportesPage({ folios, loading, onSelect }: ReportesPageProps) {
  const [periodo, setPeriodo] = useState<PeriodoRep>('hoy');
  const [ruta, setRuta] = useState<string[]>([]); // [centro, empresa, técnico]
  const [page, setPage] = useState(1);

  const base = useMemo(() => (periodo === 'hoy' ? folios.filter((f) => isToday(f.creadoEn)) : folios), [folios, periodo]);

  // Folios que cumplen el camino elegido hasta ahora.
  const alcance = useMemo(
    () => base.filter((f) => ruta.every((valor, i) => f[NIVELES_REP[i].campo] === valor)),
    [base, ruta],
  );

  const nivel = ruta.length; // 0..2 = agrupaciones, 3 = detalle de folios
  const grupos = useMemo<Grupo[]>(() => (nivel < 3 ? agrupar(alcance, NIVELES_REP[nivel].campo) : []), [alcance, nivel]);
  const totalNivel = alcance.length;
  const totalGlobal = base.length;

  const resumen = useMemo(
    () => ({
      enProceso: alcance.filter((f) => f.estado === 'en_proceso').length,
      finalizados: alcance.filter((f) => f.estado === 'finalizado').length,
      alertas: alcance.filter((f) => f.estado === 'fuera_de_zona').length,
    }),
    [alcance],
  );

  const lastPage = Math.max(1, Math.ceil(alcance.length / REP_PAGE_SIZE));
  const safePage = Math.min(page, lastPage);
  const filas = alcance.slice((safePage - 1) * REP_PAGE_SIZE, safePage * REP_PAGE_SIZE);

  const irA = (n: number) => {
    setRuta((r) => r.slice(0, n));
    setPage(1);
  };
  const entrar = (clave: string) => {
    setRuta((r) => [...r, clave]);
    setPage(1);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold leading-tight text-slate-900">Reportes</h1>
          <p className="text-sm text-slate-500">Centro de trabajo → Empresa → Técnico → Folios · {formatLongDate()}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5" role="group" aria-label="PeriodoRep">
            <Chip label="Hoy" selected={periodo === 'hoy'} onClick={() => { setPeriodo('hoy'); irA(0); }} />
            <Chip label="Todo el histórico" selected={periodo === 'todo'} onClick={() => { setPeriodo('todo'); irA(0); }} />
          </div>
          <ExportMenu folios={alcance} disabled={loading || alcance.length === 0} />
        </div>
      </div>

      <nav aria-label="Ruta del reporte" className="flex flex-wrap items-center gap-1 text-sm">
        <button
          type="button"
          onClick={() => irA(0)}
          className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 ${nivel === 0 ? 'font-semibold text-slate-900' : 'text-blue-800 hover:underline'}`}
        >
          <Home className="h-3.5 w-3.5" aria-hidden="true" /> Todos los centros
        </button>
        {ruta.map((clave, i) => (
          <span key={`${clave}-${i}`} className="inline-flex items-center gap-1">
            <ChevronRight className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
            <button
              type="button"
              onClick={() => irA(i + 1)}
              aria-current={i + 1 === nivel ? 'page' : undefined}
              className={`rounded px-1.5 py-0.5 ${i + 1 === nivel ? 'font-semibold text-slate-900' : 'text-blue-800 hover:underline'}`}
            >
              {clave}
            </button>
          </span>
        ))}
      </nav>

      <section aria-label="Resumen" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { label: 'Folios en este nivel', value: totalNivel, hint: `${porcentaje(totalNivel, totalGlobal)}% del total` },
          { label: 'En proceso', value: resumen.enProceso, hint: `${porcentaje(resumen.enProceso, totalNivel)}% del nivel` },
          { label: 'Finalizados', value: resumen.finalizados, hint: `${porcentaje(resumen.finalizados, totalNivel)}% del nivel` },
          { label: 'Alertas', value: resumen.alertas, hint: `${porcentaje(resumen.alertas, totalNivel)}% del nivel` },
        ].map((k) => (
          <div key={k.label} className="rounded-lg border border-slate-200 bg-white p-3">
            <div className="text-xs text-slate-500">{k.label}</div>
            {loading ? (
              <Skeleton className="mt-1 h-6 w-12" />
            ) : (
              <div className="text-xl font-semibold tabular-nums text-slate-900">{k.value}</div>
            )}
            <div className="text-xs tabular-nums text-slate-400">{k.hint}</div>
          </div>
        ))}
      </section>

      <section className="rounded-lg border border-slate-200 bg-white" aria-label={nivel < 3 ? NIVELES_REP[nivel].titulo : 'Detalle de folios'}>
        <div className="border-b border-slate-200 px-4 py-3">
          <h2 className="text-sm font-semibold text-slate-900">{nivel < 3 ? NIVELES_REP[nivel].titulo : 'Detalle de folios'}</h2>
          <p className="text-xs text-slate-500">
            {nivel < 3 ? 'Selecciona una fila para ver el siguiente nivel.' : 'Selecciona un folio para abrir su detalle.'}
          </p>
        </div>

        {nivel < 3 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/60">
                <tr>
                  <th scope="col" className={`${TH_REP} text-left`}>{NIVELES_REP[nivel].singular}</th>
                  <th scope="col" className={`${TH_REP} text-right`}>Folios</th>
                  <th scope="col" className={`${TH_REP} w-56 text-left`}>% del nivel</th>
                  <th scope="col" className={`${TH_REP} text-right`}>% del total</th>
                  <th scope="col" className={`${TH_REP} text-right`}>En proceso</th>
                  <th scope="col" className={`${TH_REP} text-right`}>Finalizados</th>
                  <th scope="col" className={`${TH_REP} text-right`}>Alertas</th>
                  <th scope="col" className="w-8" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading &&
                  Array.from({ length: 4 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 8 }).map((__, j) => (
                        <td key={j} className="px-4 py-3"><Skeleton className="h-4 w-16" /></td>
                      ))}
                    </tr>
                  ))}
                {!loading &&
                  grupos.map((g) => {
                    const pn = porcentaje(g.total, totalNivel);
                    return (
                      <tr
                        key={g.clave}
                        tabIndex={0}
                        onClick={() => entrar(g.clave)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            entrar(g.clave);
                          }
                        }}
                        aria-label={`Ver detalle de ${g.clave}`}
                        className="cursor-pointer transition-colors duration-150 hover:bg-slate-50 focus:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-800"
                      >
                        <td className="px-4 py-2.5 font-semibold text-slate-900">{g.clave}</td>
                        <td className="px-4 py-2.5 text-right font-semibold tabular-nums text-slate-900">{g.total}</td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                              <div className="h-full rounded-full bg-blue-800" style={{ width: `${pn}%` }} />
                            </div>
                            <span className="w-9 text-right text-xs tabular-nums text-slate-600">{pn}%</span>
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-slate-500">{porcentaje(g.total, totalGlobal)}%</td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-amber-700">{g.enProceso}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-emerald-700">{g.finalizados}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-rose-700">{g.alertas}</td>
                        <td className="pr-3 text-slate-300"><ChevronRight className="h-4 w-4" aria-hidden="true" /></td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
            {!loading && grupos.length === 0 && (
              <p className="px-4 py-12 text-center text-sm text-slate-500">Sin folios en este periodo.</p>
            )}
          </div>
        ) : (
          <>
            <FoliosTable rows={filas} loading={loading} pageSize={REP_PAGE_SIZE} showTecnico={false} onSelect={onSelect} />
            {!loading && alcance.length > 0 && (
              <Pagination page={safePage} pageSize={REP_PAGE_SIZE} total={alcance.length} onPage={setPage} />
            )}
          </>
        )}
      </section>
    </div>
  );
}

/* ========================================================================== */
/* features/admin/EmpresasPage.tsx */
/* ========================================================================== */
interface EmpresasPageProps {
  folios: Folio[];
  onNotify: (message: string) => void;
}

type FiltroEmp = 'todas' | 'activas' | 'inactivas';
const EMPRESA_VACIA: EmpresaInput = { nombre: '', rfc: '', contacto: '', telefono: '', activa: true };
const RFC_RE = /^[A-ZÑ&]{3,4}\d{6}[A-Z\d]{3}$/;

const normEmp = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const TH_EMP = 'h-9 whitespace-nowrap px-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-500';

function EmpresasPage({ folios, onNotify }: EmpresasPageProps) {
  const { items, loading, error, reload, create, update } = useCatalogo(empresasApi);
  const [query, setQuery] = useState('');
  const [filtro, setFiltro] = useState<FiltroEmp>('todas');
  const [editando, setEditando] = useState<Empresa | 'nueva' | null>(null);

  const conteo = useMemo(() => {
    const m = new Map<string, number>();
    for (const f of folios) m.set(f.empresa, (m.get(f.empresa) ?? 0) + 1);
    return m;
  }, [folios]);

  const visibles = useMemo(() => {
    const q = normEmp(query.trim());
    return items.filter((e) => {
      if (filtro === 'activas' && !e.activa) return false;
      if (filtro === 'inactivas' && e.activa) return false;
      return !q || normEmp(`${e.nombre} ${e.rfc} ${e.contacto}`).includes(q);
    });
  }, [items, query, filtro]);

  const alternar = async (e: Empresa) => {
    try {
      await update(e.id, { activa: !e.activa });
      onNotify(`Empresa ${e.nombre} ${e.activa ? 'desactivada' : 'activada'}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'No se pudo actualizar la empresa.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold leading-tight text-slate-900">Empresas</h1>
          <p className="text-sm text-slate-500">Catálogo de empresas asociadas · <span className="font-mono text-xs">/empresa</span></p>
        </div>
        <Button variant="primary" size="sm" onClick={() => setEditando('nueva')}>
          <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Nueva empresa
        </Button>
      </div>

      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <span className="flex-1">{error}</span>
          <Button size="sm" onClick={reload}>Reintentar</Button>
        </div>
      )}

      <section className="rounded-lg border border-slate-200 bg-white" aria-label="Listado de empresas">
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 p-3">
          <div className="relative w-full sm:w-72">
            <label htmlFor="buscar-empresas" className="sr-only">Buscar empresas</label>
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              id="buscar-empresas"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar nombre, RFC, contacto…"
              className="h-8 w-full rounded-md border border-slate-200 bg-white pl-8 pr-2.5 text-sm placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-800"
            />
          </div>
          <div className="flex items-center gap-1.5" role="group" aria-label="Filtrar por estatus">
            <Chip label="Todas" selected={filtro === 'todas'} onClick={() => setFiltro('todas')} />
            <Chip label="Activas" selected={filtro === 'activas'} onClick={() => setFiltro('activas')} />
            <Chip label="Inactivas" selected={filtro === 'inactivas'} onClick={() => setFiltro('inactivas')} />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/60">
              <tr>
                <th scope="col" className={TH_EMP}>Empresa</th>
                <th scope="col" className={TH_EMP}>RFC</th>
                <th scope="col" className={TH_EMP}>Contacto</th>
                <th scope="col" className={`${TH_EMP} text-right`}>Folios</th>
                <th scope="col" className={TH_EMP}>Estatus</th>
                <th scope="col" className={`${TH_EMP} text-right`}>Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading &&
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 6 }).map((__, j) => (
                      <td key={j} className="px-4 py-3"><Skeleton className="h-4 w-24" /></td>
                    ))}
                  </tr>
                ))}
              {!loading &&
                visibles.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-semibold text-slate-900">{e.nombre}</td>
                    <td className="px-4 py-2.5 font-mono text-xs tabular-nums text-slate-600">{e.rfc || '—'}</td>
                    <td className="px-4 py-2.5">
                      <div className="text-slate-900">{e.contacto || '—'}</div>
                      <div className="font-mono text-xs tabular-nums text-slate-500">{e.telefono}</div>
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-slate-700">{conteo.get(e.nombre) ?? 0}</td>
                    <td className="px-4 py-2.5">
                      <Badge tone={e.activa ? 'emerald' : 'neutral'} dot>{e.activa ? 'Activa' : 'Inactiva'}</Badge>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex justify-end gap-1.5">
                        <Button size="sm" onClick={() => setEditando(e)} aria-label={`Editar ${e.nombre}`}>
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Editar
                        </Button>
                        <Button size="sm" onClick={() => void alternar(e)} aria-label={`${e.activa ? 'Desactivar' : 'Activar'} ${e.nombre}`}>
                          <Power className="h-3.5 w-3.5" aria-hidden="true" /> {e.activa ? 'Desactivar' : 'Activar'}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
          {!loading && visibles.length === 0 && (
            <p className="px-4 py-12 text-center text-sm text-slate-500">No hay empresas con este filtro.</p>
          )}
        </div>
      </section>

      {editando && (
        <EmpresaForm
          empresa={editando === 'nueva' ? null : editando}
          existentes={items}
          onClose={() => setEditando(null)}
          onSave={async (datos) => {
            if (editando === 'nueva') {
              await create(datos);
              onNotify(`Empresa ${datos.nombre} creada.`);
            } else {
              await update(editando.id, datos);
              onNotify(`Empresa ${datos.nombre} actualizada.`);
            }
            setEditando(null);
          }}
        />
      )}
    </div>
  );
}

function EmpresaForm({
  empresa,
  existentes,
  onClose,
  onSave,
}: {
  empresa: Empresa | null;
  existentes: Empresa[];
  onClose: () => void;
  onSave: (datos: EmpresaInput) => Promise<void>;
}) {
  const [datos, setDatos] = useState<EmpresaInput>(
    empresa ? { nombre: empresa.nombre, rfc: empresa.rfc, contacto: empresa.contacto, telefono: empresa.telefono, activa: empresa.activa } : EMPRESA_VACIA,
  );
  const [errores, setErrores] = useState<Partial<Record<keyof EmpresaInput, string>>>({});
  const [saving, setSaving] = useState(false);
  const [fallo, setFallo] = useState<string | null>(null);

  const set = <K extends keyof EmpresaInput>(k: K, v: EmpresaInput[K]) => setDatos((d) => ({ ...d, [k]: v }));

  const validar = (): boolean => {
    const e: Partial<Record<keyof EmpresaInput, string>> = {};
    const nombre = datos.nombre.trim();
    if (!nombre) e.nombre = 'El nombre es obligatorio.';
    else if (existentes.some((x) => x.id !== empresa?.id && normEmp(x.nombre) === normEmp(nombre))) e.nombre = 'Ya existe una empresa con ese nombre.';
    const rfc = datos.rfc.trim().toUpperCase();
    if (rfc && !RFC_RE.test(rfc)) e.rfc = 'RFC no válido (12 o 13 caracteres).';
    if (datos.telefono.trim() && datos.telefono.replace(/\D/g, '').length < 10) e.telefono = 'Ingresa al menos 10 dígitos.';
    setErrores(e);
    return Object.keys(e).length === 0;
  };

  const enviar = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!validar()) return;
    setSaving(true);
    setFallo(null);
    try {
      await onSave({
        nombre: datos.nombre.trim(),
        rfc: datos.rfc.trim().toUpperCase(),
        contacto: datos.contacto.trim(),
        telefono: datos.telefono.trim(),
        activa: datos.activa,
      });
    } catch (e) {
      setFallo(e instanceof Error ? e.message : 'No se pudo guardar.');
      setSaving(false);
    }
  };

  return (
    <Modal
      title={empresa ? 'Editar empresa' : 'Nueva empresa'}
      description="Los folios se asocian a la empresa por su nombre."
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose} disabled={saving}>Cancelar</Button>
          <Button variant="primary" type="submit" form="form-empresa" disabled={saving}>
            {saving ? 'Guardando…' : 'Guardar'}
          </Button>
        </>
      }
    >
      <form id="form-empresa" onSubmit={(e) => void enviar(e)} noValidate className="space-y-3">
        <FormField id="emp-nombre" label="Nombre *" error={errores.nombre}>
          <input id="emp-nombre" className={INPUT_BASE} value={datos.nombre} onChange={(e) => set('nombre', e.target.value)} autoFocus aria-invalid={!!errores.nombre} />
        </FormField>
        <FormField id="emp-rfc" label="RFC" error={errores.rfc} hint="Opcional.">
          <input id="emp-rfc" className={`${INPUT_BASE} font-mono uppercase`} value={datos.rfc} onChange={(e) => set('rfc', e.target.value)} aria-invalid={!!errores.rfc} />
        </FormField>
        <div className="grid grid-cols-2 gap-3">
          <FormField id="emp-contacto" label="Contacto">
            <input id="emp-contacto" className={INPUT_BASE} value={datos.contacto} onChange={(e) => set('contacto', e.target.value)} />
          </FormField>
          <FormField id="emp-tel" label="Teléfono" error={errores.telefono}>
            <input id="emp-tel" inputMode="tel" className={`${INPUT_BASE} font-mono`} value={datos.telefono} onChange={(e) => set('telefono', e.target.value)} aria-invalid={!!errores.telefono} />
          </FormField>
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={datos.activa} onChange={(e) => set('activa', e.target.checked)} className="h-4 w-4 rounded border-slate-300" />
          Empresa activa
        </label>
        {fallo && <p role="alert" className="text-xs text-rose-700">{fallo}</p>}
      </form>
    </Modal>
  );
}

/* ========================================================================== */
/* features/admin/UsuariosPage.tsx */
/* ========================================================================== */
interface UsuariosPageProps {
  onNotify: (message: string) => void;
}

type FiltroUsr = 'todos' | Role;
const ROLES_LISTA: Role[] = ['admin', 'supervisor', 'tecnico'];
const CORREO_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const normUsr = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const TH_USR = 'h-9 whitespace-nowrap px-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-500';
const ROL_TONE = { admin: 'blue', supervisor: 'amber', tecnico: 'neutral' } as const;

const VACIO: UsuarioInput = { nombre: '', expediente: '', correo: '', rol: 'tecnico', zona: ZONAS[0], activo: true, password: '' };

function generarPassword(): string {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const bytes = new Uint32Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => abc[b % abc.length]).join('');
}

function UsuariosPage({ onNotify }: UsuariosPageProps) {
  const { items, loading, error, reload, create, update } = useCatalogo(usuariosApi);
  const [query, setQuery] = useState('');
  const [filtro, setFiltro] = useState<FiltroUsr>('todos');
  const [editando, setEditando] = useState<Usuario | 'nuevo' | null>(null);

  const visibles = useMemo(() => {
    const q = normUsr(query.trim());
    return items.filter((u) => (filtro === 'todos' || u.rol === filtro) && (!q || normUsr(`${u.nombre} ${u.expediente} ${u.correo}`).includes(q)));
  }, [items, query, filtro]);

  const alternar = async (u: Usuario) => {
    try {
      await update(u.id, { activo: !u.activo });
      onNotify(`Acceso de ${u.nombre} ${u.activo ? 'desactivado' : 'activado'}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'No se pudo actualizar el usuario.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold leading-tight text-slate-900">Usuarios y técnicos</h1>
          <p className="text-sm text-slate-500">Altas, roles y credenciales de acceso · <span className="font-mono text-xs">/usuario</span></p>
        </div>
        <Button variant="primary" size="sm" onClick={() => setEditando('nuevo')}>
          <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Nuevo usuario
        </Button>
      </div>

      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <span className="flex-1">{error}</span>
          <Button size="sm" onClick={reload}>Reintentar</Button>
        </div>
      )}

      <section className="rounded-lg border border-slate-200 bg-white" aria-label="Listado de usuarios">
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 p-3">
          <div className="relative w-full sm:w-72">
            <label htmlFor="buscar-usuarios" className="sr-only">Buscar usuarios</label>
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              id="buscar-usuarios"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar nombre, expediente, correo…"
              className="h-8 w-full rounded-md border border-slate-200 bg-white pl-8 pr-2.5 text-sm placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-800"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtrar por rol">
            <Chip label="Todos" count={items.length} selected={filtro === 'todos'} onClick={() => setFiltro('todos')} />
            {ROLES_LISTA.map((r) => (
              <Chip key={r} label={ROLE_LABEL[r]} count={items.filter((u) => u.rol === r).length} selected={filtro === r} onClick={() => setFiltro(r)} />
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/60">
              <tr>
                <th scope="col" className={TH_USR}>Usuario</th>
                <th scope="col" className={TH_USR}>Expediente</th>
                <th scope="col" className={TH_USR}>Rol</th>
                <th scope="col" className={TH_USR}>Zona</th>
                <th scope="col" className={TH_USR}>Acceso</th>
                <th scope="col" className={`${TH_USR} text-right`}>Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading &&
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 6 }).map((__, j) => (
                      <td key={j} className="px-4 py-3"><Skeleton className="h-4 w-24" /></td>
                    ))}
                  </tr>
                ))}
              {!loading &&
                visibles.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5">
                      <div className="font-semibold text-slate-900">{u.nombre}</div>
                      <div className="text-xs text-slate-500">{u.correo}</div>
                    </td>
                    <td className="px-4 py-2.5 font-mono tabular-nums text-slate-600">{u.expediente}</td>
                    <td className="px-4 py-2.5"><Badge tone={ROL_TONE[u.rol]}>{ROLE_LABEL[u.rol]}</Badge></td>
                    <td className="px-4 py-2.5 text-slate-700">{u.zona}</td>
                    <td className="px-4 py-2.5"><Badge tone={u.activo ? 'emerald' : 'neutral'} dot>{u.activo ? 'Activo' : 'Suspendido'}</Badge></td>
                    <td className="px-4 py-2.5">
                      <div className="flex justify-end gap-1.5">
                        <Button size="sm" onClick={() => setEditando(u)} aria-label={`Editar ${u.nombre}`}>
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Editar
                        </Button>
                        <Button size="sm" onClick={() => void alternar(u)} aria-label={`${u.activo ? 'Suspender' : 'Activar'} a ${u.nombre}`}>
                          <Power className="h-3.5 w-3.5" aria-hidden="true" /> {u.activo ? 'Suspender' : 'Activar'}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
          {!loading && visibles.length === 0 && (
            <p className="px-4 py-12 text-center text-sm text-slate-500">No hay usuarios con este filtro.</p>
          )}
        </div>
      </section>

      {editando && (
        <UsuarioForm
          usuario={editando === 'nuevo' ? null : editando}
          existentes={items}
          onClose={() => setEditando(null)}
          onSave={async (datos) => {
            if (editando === 'nuevo') {
              await create(datos);
              onNotify(`Usuario ${datos.nombre} creado con credenciales de acceso.`);
            } else {
              await update(editando.id, datos);
              onNotify(`Usuario ${datos.nombre} actualizado${datos.password ? ' y contraseña restablecida' : ''}.`);
            }
            setEditando(null);
          }}
        />
      )}
    </div>
  );
}

type ErroresUsr = Partial<Record<keyof UsuarioInput, string>>;

function UsuarioForm({
  usuario,
  existentes,
  onClose,
  onSave,
}: {
  usuario: Usuario | null;
  existentes: Usuario[];
  onClose: () => void;
  onSave: (datos: UsuarioInput) => Promise<void>;
}) {
  const [datos, setDatos] = useState<UsuarioInput>(
    usuario
      ? { nombre: usuario.nombre, expediente: usuario.expediente, correo: usuario.correo, rol: usuario.rol, zona: usuario.zona, activo: usuario.activo, password: '' }
      : VACIO,
  );
  const [errores, setErrores] = useState<ErroresUsr>({});
  const [saving, setSaving] = useState(false);
  const [fallo, setFallo] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);

  const set = <K extends keyof UsuarioInput>(k: K, v: UsuarioInput[K]) => setDatos((d) => ({ ...d, [k]: v }));

  const validar = (): boolean => {
    const e: ErroresUsr = {};
    if (!datos.nombre.trim()) e.nombre = 'El nombre es obligatorio.';
    const exp = datos.expediente.trim();
    if (!exp) e.expediente = 'El expediente es obligatorio.';
    else if (existentes.some((x) => x.id !== usuario?.id && x.expediente === exp)) e.expediente = 'Ese expediente ya está asignado.';
    const correo = datos.correo.trim();
    if (!CORREO_RE.test(correo)) e.correo = 'Correo no válido.';
    else if (existentes.some((x) => x.id !== usuario?.id && x.correo.toLowerCase() === correo.toLowerCase())) e.correo = 'Ese correo ya está registrado.';
    const pw = datos.password ?? '';
    if (!usuario && pw.length < 8) e.password = 'La contraseña debe tener al menos 8 caracteres.';
    if (usuario && pw && pw.length < 8) e.password = 'Mínimo 8 caracteres (o déjala vacía para conservar la actual).';
    setErrores(e);
    return Object.keys(e).length === 0;
  };

  const enviar = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!validar()) return;
    setSaving(true);
    setFallo(null);
    try {
      const { password, ...resto } = datos;
      await onSave({
        ...resto,
        nombre: datos.nombre.trim(),
        expediente: datos.expediente.trim(),
        correo: datos.correo.trim().toLowerCase(),
        ...(password ? { password } : {}),
      });
    } catch (e) {
      setFallo(e instanceof Error ? e.message : 'No se pudo guardar.');
      setSaving(false);
    }
  };

  return (
    <Modal
      title={usuario ? 'Editar usuario' : 'Nuevo usuario'}
      description="Define el rol, la zona y las credenciales de acceso."
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose} disabled={saving}>Cancelar</Button>
          <Button variant="primary" type="submit" form="form-usuario" disabled={saving}>
            {saving ? 'Guardando…' : 'Guardar'}
          </Button>
        </>
      }
    >
      <form id="form-usuario" onSubmit={(e) => void enviar(e)} noValidate className="space-y-3">
        <FormField id="usr-nombre" label="Nombre completo *" error={errores.nombre}>
          <input id="usr-nombre" className={INPUT_BASE} value={datos.nombre} onChange={(e) => set('nombre', e.target.value)} autoFocus aria-invalid={!!errores.nombre} />
        </FormField>
        <div className="grid grid-cols-2 gap-3">
          <FormField id="usr-exp" label="Expediente *" error={errores.expediente}>
            <input id="usr-exp" className={`${INPUT_BASE} font-mono`} value={datos.expediente} onChange={(e) => set('expediente', e.target.value)} aria-invalid={!!errores.expediente} />
          </FormField>
          <FormField id="usr-correo" label="Correo *" error={errores.correo}>
            <input id="usr-correo" type="email" className={INPUT_BASE} value={datos.correo} onChange={(e) => set('correo', e.target.value)} aria-invalid={!!errores.correo} />
          </FormField>
          <FormField id="usr-rol" label="Rol">
            <select id="usr-rol" className={INPUT_BASE} value={datos.rol} onChange={(e) => set('rol', e.target.value as Role)}>
              {ROLES_LISTA.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
            </select>
          </FormField>
          <FormField id="usr-zona" label="Zona">
            <select id="usr-zona" className={INPUT_BASE} value={datos.zona} onChange={(e) => set('zona', e.target.value as Zona)}>
              {ZONAS.map((z) => <option key={z} value={z}>{z}</option>)}
            </select>
          </FormField>
        </div>
        <FormField
          id="usr-pw"
          label={usuario ? 'Restablecer contraseña' : 'Contraseña *'}
          error={errores.password}
          hint={usuario ? 'Déjala vacía para conservar la actual.' : 'Mínimo 8 caracteres. Compártela con el usuario por un canal seguro.'}
        >
          <div className="flex gap-2">
            <input
              id="usr-pw"
              type={visible ? 'text' : 'password'}
              autoComplete="new-password"
              className={`${INPUT_BASE} font-mono`}
              value={datos.password ?? ''}
              onChange={(e) => set('password', e.target.value)}
              aria-invalid={!!errores.password}
            />
            <Button
              onClick={() => {
                set('password', generarPassword());
                setVisible(true);
              }}
            >
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" /> Generar
            </Button>
          </div>
        </FormField>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={datos.activo} onChange={(e) => set('activo', e.target.checked)} className="h-4 w-4 rounded border-slate-300" />
          Acceso habilitado
        </label>
        {fallo && <p role="alert" className="text-xs text-rose-700">{fallo}</p>}
      </form>
    </Modal>
  );
}

/* ========================================================================== */
/* features/ingesta/ConfidenceChip.tsx */
/* ========================================================================== */
function confidenceTone(pct: number): Tone {
  if (pct >= 80) return 'emerald';
  if (pct >= 50) return 'amber';
  return 'rose';
}

function ConfidenceChip({ value }: { value: number }) {
  return (
    <Badge tone={confidenceTone(value)}>
      <Gauge className="h-3 w-3" aria-hidden="true" />
      <span className="tabular-nums">{value}%</span> Confianza
    </Badge>
  );
}

/* ========================================================================== */
/* features/ingesta/FieldRow.tsx */
/* ========================================================================== */
interface FieldRowProps {
  label: string;
  htmlFor?: string;
  /** 0 a 1. 0 se muestra como "No detectado". */
  confidence: number;
  children: ReactNode;
}

function FieldRow({ label, htmlFor, confidence, children }: FieldRowProps) {
  const found = confidence > 0;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={htmlFor} className="text-xs uppercase tracking-wider text-slate-500">
          {label}
        </label>
        <span className={cn('text-xs tabular-nums', found ? 'text-slate-400' : 'text-amber-700')}>
          {found ? `${Math.round(confidence * 100)}%` : 'No detectado'}
        </span>
      </div>
      {children}
    </div>
  );
}

const INPUT_CLASS =
  'h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-sm text-slate-900 transition-colors duration-150 placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-800';

/* ========================================================================== */
/* features/ingesta/IngestaPage.tsx */
/* ========================================================================== */
interface IngestaPageProps {
  tecnico: string;
  zona: Zona;
  onCreate: (input: NewFolioInput) => Promise<Folio>;
  onCreated: (folio: Folio) => void;
}

interface Draft {
  expediente: string;
  folio: string;
  empresa: string;
  centroTrabajo: string;
  telefonos: string[];
  telefonosSel: string[];
  ubicaciones: string[];
  ubicacionesSel: string[];
}

const EMPTY_DRAFT: Draft = {
  expediente: '',
  folio: '',
  empresa: '',
  centroTrabajo: '',
  telefonos: [],
  telefonosSel: [],
  ubicaciones: [],
  ubicacionesSel: [],
};

const toggle = (list: string[], value: string) =>
  list.includes(value) ? list.filter((x) => x !== value) : [...list, value];

function IngestaPage({ tecnico, zona, onCreate, onCreated }: IngestaPageProps) {
  const [text, setText] = useState('');
  const [runId, setRunId] = useState(0);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [memory, setMemory] = useState<Memory>(() => loadMemory());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const deferredText = useDeferredValue(text);
  const parsed = useMemo(() => parseIngesta(deferredText), [deferredText]);
  const hasText = text.trim().length > 0;

  // Cada extracción nueva (al escribir o al pulsar "Procesar") reinicia el borrador editable.
  useEffect(() => {
    setDraft({
      expediente: parsed.expediente,
      folio: parsed.folio,
      empresa: parsed.empresa,
      centroTrabajo: parsed.centroTrabajo,
      telefonos: parsed.telefonos,
      telefonosSel: parsed.telefonos,
      ubicaciones: parsed.ubicaciones,
      ubicacionesSel: parsed.ubicaciones.slice(0, 1),
    });
  }, [parsed, runId]);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));

  const missing = [
    !draft.expediente.trim() && 'expediente',
    !draft.folio.trim() && 'folio',
    !draft.empresa.trim() && 'empresa',
  ].filter(Boolean) as string[];

  const empresaSug = suggest(memory.empresas, draft.empresa);
  const centroSug = suggest(memory.centros, draft.centroTrabajo);
  const ubicSug = suggest(memory.ubicaciones, '', draft.ubicaciones);

  const process = () => {
    setText((t) => normalizeText(t));
    setRunId((n) => n + 1);
  };

  const clear = () => {
    setText('');
    setError(null);
  };

  const confirm = async () => {
    if (missing.length > 0 || saving) return;
    setSaving(true);
    setError(null);
    try {
      const ubicaciones = draft.ubicacionesSel;
      const created = await onCreate({
        folio: draft.folio.trim(),
        expediente: draft.expediente.trim(),
        empresa: draft.empresa.trim(),
        centroTrabajo: draft.centroTrabajo.trim(),
        tecnico,
        zona,
        ubicacion: ubicaciones[0] ?? '',
        telefonos: draft.telefonosSel,
        textoOriginal: text.trim(),
        tags: [draft.empresa.trim(), draft.centroTrabajo.trim()].filter(Boolean),
      });
      setMemory((m) => rememberValues(m, { empresa: draft.empresa, centro: draft.centroTrabajo, ubicaciones }));
      clear();
      onCreated(created);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo crear el folio. Intenta de nuevo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold leading-tight text-slate-900">Captura de folios</h1>
        <p className="text-sm text-slate-500">Pega el texto del reporte. Los campos se extraen al momento y puedes corregirlos antes de crear el folio.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Entrada */}
        <section className="flex flex-col rounded-lg border border-slate-200 bg-white" aria-label="Texto de origen">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <ClipboardPaste className="h-4 w-4 text-slate-400" aria-hidden="true" />
              Texto sin estructurar
            </h2>
            <span className="text-xs tabular-nums text-slate-400">{text.length} caracteres</span>
          </div>
          <div className="flex-1 p-4">
            <label htmlFor="texto-origen" className="sr-only">Texto del reporte</label>
            <textarea
              id="texto-origen"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={'Expediente: 2026-GDL-00481\nFolio: 784512\nEmpresa: …\nTel: 33 1234 5678\nUbicación: …'}
              spellCheck={false}
              className="min-h-[340px] w-full resize-y rounded-md border border-slate-200 bg-white p-3 font-mono text-[13px] leading-relaxed text-slate-900 transition-colors duration-150 placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-800 lg:min-h-[460px]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 px-4 py-3">
            <Button variant="primary" onClick={process} disabled={!hasText}>
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Procesar
            </Button>
            <Button onClick={() => setText(SAMPLE_TEXT)}>
              <FileInput className="h-4 w-4" aria-hidden="true" />
              Cargar ejemplo
            </Button>
            <Button variant="ghost" onClick={clear} disabled={!hasText} className="ml-auto">
              <Eraser className="h-4 w-4" aria-hidden="true" />
              Limpiar
            </Button>
          </div>
        </section>

        {/* Previsualización */}
        <section className="flex flex-col rounded-lg border border-slate-200 bg-white" aria-label="Campos extraídos" aria-live="polite">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
            <h2 className="text-sm font-semibold text-slate-900">Campos extraídos</h2>
            {hasText && <ConfidenceChip value={parsed.confidence} />}
          </div>

          {!hasText ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 py-16 text-center">
              <Sparkles className="h-6 w-6 text-slate-300" aria-hidden="true" />
              <p className="text-sm font-semibold text-slate-900">Aún no hay texto</p>
              <p className="max-w-xs text-xs text-slate-500">Pega un reporte a la izquierda o carga el ejemplo para ver la extracción en tiempo real.</p>
            </div>
          ) : (
            <div className="flex-1 space-y-4 overflow-y-auto p-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FieldRow label="Expediente" htmlFor="f-expediente" confidence={parsed.fieldConfidence.expediente}>
                  <input id="f-expediente" className={`${INPUT_CLASS} font-mono`} value={draft.expediente} onChange={(e) => set('expediente', e.target.value)} />
                </FieldRow>
                <FieldRow label="Folio" htmlFor="f-folio" confidence={parsed.fieldConfidence.folio}>
                  <input id="f-folio" className={`${INPUT_CLASS} font-mono`} value={draft.folio} onChange={(e) => set('folio', e.target.value)} />
                </FieldRow>
              </div>

              <FieldRow label="Empresa" htmlFor="f-empresa" confidence={parsed.fieldConfidence.empresa}>
                <input id="f-empresa" className={INPUT_CLASS} value={draft.empresa} onChange={(e) => set('empresa', e.target.value)} />
                {empresaSug.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {empresaSug.map((s) => (
                      <Chip key={s} suggestion label={s} onClick={() => set('empresa', s)} />
                    ))}
                  </div>
                )}
              </FieldRow>

              <FieldRow label="Centro de trabajo" htmlFor="f-centro" confidence={parsed.fieldConfidence.centroTrabajo}>
                <input id="f-centro" className={INPUT_CLASS} value={draft.centroTrabajo} onChange={(e) => set('centroTrabajo', e.target.value)} />
                {centroSug.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {centroSug.map((s) => (
                      <Chip key={s} suggestion label={s} onClick={() => set('centroTrabajo', s)} />
                    ))}
                  </div>
                )}
              </FieldRow>

              <FieldRow label="Teléfonos" confidence={parsed.fieldConfidence.telefonos}>
                {draft.telefonos.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {draft.telefonos.map((t) => (
                      <Chip key={t} label={t} selected={draft.telefonosSel.includes(t)} onClick={() => set('telefonosSel', toggle(draft.telefonosSel, t))} />
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">Sin teléfonos de 10 dígitos en el texto.</p>
                )}
              </FieldRow>

              <FieldRow label="Ubicaciones" confidence={parsed.fieldConfidence.ubicaciones}>
                {draft.ubicaciones.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {draft.ubicaciones.map((u) => (
                      <Chip key={u} label={u} selected={draft.ubicacionesSel.includes(u)} onClick={() => set('ubicacionesSel', toggle(draft.ubicacionesSel, u))} />
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">Sin ubicaciones detectadas.</p>
                )}
                {ubicSug.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <p className="text-xs text-slate-400">De la memoria</p>
                    <div className="flex flex-wrap gap-1.5">
                      {ubicSug.map((s) => (
                        <Chip
                          key={s}
                          suggestion
                          label={s}
                          onClick={() => setDraft((d) => ({ ...d, ubicaciones: [...d.ubicaciones, s], ubicacionesSel: [...d.ubicacionesSel, s] }))}
                        />
                      ))}
                    </div>
                  </div>
                )}
                {draft.ubicacionesSel.length > 1 && (
                  <p className="pt-1 text-xs text-slate-500">La primera seleccionada será la ubicación principal del folio.</p>
                )}
              </FieldRow>
            </div>
          )}

          <div className="space-y-2 border-t border-slate-200 px-4 py-3">
            {error && (
              <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p>
            )}
            <div className="flex items-center justify-between gap-3">
              <p className="min-w-0 text-xs text-slate-500">
                {hasText && missing.length > 0 ? `Falta: ${missing.join(', ')}` : 'Se registrará como En proceso.'}
              </p>
              <Button variant="primary" onClick={confirm} disabled={!hasText || missing.length > 0 || saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Confirmar y crear folio
              </Button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* App.tsx */
/* ========================================================================== */
function App() {
  const { user } = useSession();
  const { folios, loading, error, reload, create, update } = useFolios();
  const [selected, setView] = useState<View | null>(null);
  const [zona, setZona] = useState<ZonaContext>('todas');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  // Alcance de datos: el técnico solo ve sus folios; supervisor y admin ven todo; la zona filtra por contexto.
  const scoped = useMemo(
    () =>
      folios.filter(
        (f) => (zona === 'todas' || f.zona === zona) && (user.role !== 'tecnico' || f.tecnico === user.nombre),
      ),
    [folios, zona, user.role, user.nombre],
  );

  // Pantalla de inicio: el Dashboard para admin y supervisor; "Mis folios" para el técnico.
  // Si el rol activo no tiene acceso a la vista elegida (p. ej. al cambiar de rol), vuelve al inicio.
  const selectedFolio = useMemo(() => scoped.find((f) => f.id === selectedId) ?? null, [scoped, selectedId]);
  const closeDetalle = useCallback(() => setSelectedId(null), []);
  const navigate = useCallback((v: View) => {
    setSelectedId(null);
    setView(v);
  }, []);

  const home: View = user.role === 'tecnico' ? 'folios' : 'operativo';
  const view: View = NAV_ITEMS.some((i) => i.view === selected && i.roles.includes(user.role)) ? (selected as View) : home;

  const navItem = NAV_ITEMS.find((i) => i.view === view);
  const pageLabel = navItem ? navItem.label[user.role] : '';
  const breadcrumbs = ['DIPAG', zonaLabel(zona), pageLabel];
  const captureZona: Zona = zona === 'todas' ? ZONAS[0] : zona;

  return (
    <>
      <AppLayout
        role={user.role}
        userName={user.nombre}
        view={view}
        onNavigate={navigate}
        breadcrumbs={breadcrumbs}
        zona={zona}
        onZona={setZona}
      >
        {view === 'folios' && (
          <Dashboard folios={scoped} loading={loading} error={error} role={user.role}
            onReload={reload}
            onSelect={(f) => setSelectedId(f.id)}
          />
        )}
        {view === 'reportes' && <ReportesPage folios={scoped} loading={loading} onSelect={(f) => setSelectedId(f.id)} />}
        {view === 'empresas' && <EmpresasPage folios={folios} onNotify={setToast} />}
        {view === 'usuarios' && <UsuariosPage onNotify={setToast} />}
        {view === 'operativo' && <DashboardOperativo />}
        {view === 'ingesta' && (
          <IngestaPage
            tecnico={user.nombre}
            zona={captureZona}
            onCreate={create}
            onCreated={(f) => {
              setToast(`Folio ${f.folio} creado y asignado a ${f.tecnico}.`);
              navigate('folios');
            }}
          />
        )}
      </AppLayout>
      {selectedFolio && <FolioDetalle folio={selectedFolio} onClose={closeDetalle} onUpdate={update} />}
      <Toast message={toast} onClose={closeToast} />
    </>
  );
}

/* ======================================================================== */
/* Raíz: estilos base + proveedor de sesión                                  */
/* ======================================================================== */

const BASE_CSS = `
  html, body, #root { height: 100%; }
  body { margin: 0; background: #F8FAFC; color: #0F172A; font-family: Inter, ui-sans-serif, system-ui, sans-serif; font-size: 14px; -webkit-font-smoothing: antialiased; }
  .font-mono { font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace !important; }
  :focus-visible { outline: 2px solid #1E40AF; outline-offset: 1px; }
  @media (prefers-reduced-motion: reduce) { * { transition-duration: 0.01ms !important; animation-duration: 0.01ms !important; } }
`;

export default function DipagSeguimiento() {
  return (
    <SessionProvider>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&family=JetBrains+Mono:wght@400;600&display=swap" />
      <style>{BASE_CSS}</style>
      <App />
    </SessionProvider>
  );
}
