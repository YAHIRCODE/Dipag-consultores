import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  FileStack,
  FileText,
  Loader2,
  RefreshCw,
  Smartphone,
  Table,
  Trophy,
  type LucideIcon,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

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

/** Datos de demostración: se usan solo cuando no hay URL de API configurada. */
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
/*  Cliente HTTP                                                               */
/* -------------------------------------------------------------------------- */

function authHeaders(): Record<string, string> {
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
  const res = await fetch(`${base}${ruta}`, { headers: { Accept: 'application/json', ...authHeaders() }, signal });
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
  const res = await fetch(`${base}${ruta}`, { headers: authHeaders() });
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

type Tono = 'neutral' | 'amber' | 'emerald' | 'rose';

const TONOS: Record<Tono, string> = {
  neutral: 'bg-slate-100 text-slate-600 border-slate-200',
  amber: 'bg-amber-50 text-amber-700 border-amber-200',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  rose: 'bg-rose-50 text-rose-700 border-rose-200',
};

const ESTADOS: Record<EstadoFolio, { etiqueta: string; tono: Tono }> = {
  proceso: { etiqueta: 'En proceso', tono: 'amber' },
  finalizado: { etiqueta: 'Finalizado', tono: 'emerald' },
  alerta: { etiqueta: 'Alerta', tono: 'rose' },
  uso_app: { etiqueta: 'Uso de app', tono: 'rose' },
};

function Badge({ tono, punto = false, children }: { tono: Tono; punto?: boolean; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-semibold ${TONOS[tono]}`}>
      {punto && <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" aria-hidden="true" />}
      {children}
    </span>
  );
}

function EstadoBadge({ estado }: { estado: string }) {
  const def = ESTADOS[estado as EstadoFolio];
  return (
    <Badge tono={def?.tono ?? 'neutral'} punto>
      {def?.etiqueta ?? estado}
    </Badge>
  );
}

/** Detección de app simulada: usa el dato real si existe; si no, la deriva del estado del folio. */
function deteccionApp(f: UltimoFolioDto): boolean {
  if (typeof f.deteccion_app === 'boolean') return f.deteccion_app;
  return f.estado !== 'uso_app' && f.estado !== 'alerta';
}

function Skeleton({ className }: { className: string }) {
  return <div className={`animate-pulse rounded-md bg-slate-200/70 ${className}`} aria-hidden="true" />;
}

interface KpiProps {
  etiqueta: string;
  valor: number;
  detalle: string;
  icono: LucideIcon;
  tono: Tono;
  cargando: boolean;
}

function Kpi({ etiqueta, valor, detalle, icono: Icono, tono, cargando }: KpiProps) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs uppercase tracking-wider text-slate-500">{etiqueta}</span>
        <span className={`flex h-7 w-7 items-center justify-center rounded-md border ${TONOS[tono]}`}>
          <Icono className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      {cargando ? (
        <>
          <Skeleton className="mt-3 h-8 w-20" />
          <Skeleton className="mt-2 h-3.5 w-36" />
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

export default function DashboardOperativo({ apiUrl = '' }: DashboardOperativoProps) {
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
      if (!base) throw new Error('La exportación necesita la API: define VITE_API_URL en dipag-ui/.env.');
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
                  <Skeleton className="h-3.5 w-40" />
                  <Skeleton className="h-2.5 w-full" />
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
                  <Skeleton className="h-6 w-6" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-3.5 w-32" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                  <Skeleton className="h-5 w-10" />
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
                  <Badge tono="emerald">
                    <span className="tabular-nums">{num(t.folios_atendidos)}</span> folios
                  </Badge>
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
                        <Skeleton className={`h-4 ${ancho}`} />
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
                        <Badge tono={app ? 'emerald' : 'rose'}>
                          <Smartphone className="h-3 w-3" aria-hidden="true" />
                          {app ? 'App activa' : 'Sin señal de app'}
                        </Badge>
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
