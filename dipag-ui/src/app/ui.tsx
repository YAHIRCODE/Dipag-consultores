import { ChevronRight, Inbox, type LucideIcon } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import type { Tono } from '../components/ui/Toast';
import { cn } from '../lib/cn';
import type { Estado } from './types';

/** Muestra un aviso flotante; los errores van con `tono = 'error'`. */
export type Avisar = (mensaje: string, tono?: Tono) => void;

/** Carga datos de la API y permite recargarlos. `clave` vuelve a pedirlos al cambiar. */
export function useDatos<T>(cargar: () => Promise<T>, clave = '') {
  const [datos, setDatos] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [vuelta, setVuelta] = useState(0);
  // Siempre la versión más reciente de `cargar`, sin volver a pedir datos en cada render
  const cargarRef = useRef(cargar);
  cargarRef.current = cargar;
  useEffect(() => {
    let vigente = true;
    setDatos(null);
    setError(null);
    cargarRef.current().then(
      (d) => vigente && setDatos(d),
      (e: Error) => vigente && setError(e.message),
    );
    return () => {
      vigente = false;
    };
  }, [clave, vuelta]);
  const recargar = useCallback(() => setVuelta((v) => v + 1), []);
  return { datos, error, recargar };
}

/** "1 registro", "3 registros". */
export const plural = (n: number, uno: string, varios: string) => `${n.toLocaleString('es-MX')} ${n === 1 ? uno : varios}`;

export function Titulo({ texto, sub, children }: { texto: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pb-1">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">{texto}</h1>
        {sub && <p className="mt-0.5 text-sm text-slate-600">{sub}</p>}
      </div>
      <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">{children}</div>
    </div>
  );
}

export function Tarjeta({ titulo, ayuda, paso, acciones, children, className = '' }: {
  titulo?: string;
  ayuda?: string;
  paso?: number;
  acciones?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn('overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-card', className)}>
      {titulo && (
        <header className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-5 py-3.5">
          {paso && <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-700 text-xs font-semibold text-white">{paso}</span>}
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-semibold text-slate-900">{titulo}</h2>
            {ayuda && <p className="text-xs text-slate-500">{ayuda}</p>}
          </div>
          {acciones}
        </header>
      )}
      {children}
    </section>
  );
}

export function Cifra({ etiqueta, valor, nota, icono: Icono, tono = 'blue' }: {
  etiqueta: string;
  valor: ReactNode;
  nota?: string;
  icono: LucideIcon;
  tono?: 'blue' | 'emerald' | 'amber' | 'rose';
}) {
  const tonos = { blue: 'bg-blue-50 text-blue-700', emerald: 'bg-emerald-50 text-emerald-700', amber: 'bg-amber-50 text-amber-700', rose: 'bg-rose-50 text-rose-700' };
  return (
    <div className="min-w-0 rounded-xl border border-slate-200/80 bg-white p-4 shadow-card">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm text-slate-600">{etiqueta}</p>
        <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', tonos[tono])}>
          <Icono className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      <p className="text-3xl font-semibold tabular-nums tracking-tight text-slate-900">{valor}</p>
      {nota && <p className="mt-1 truncate text-xs text-slate-500" title={nota}>{nota}</p>}
    </div>
  );
}

/** Selector de opciones excluyentes. */
export function Segmentos<T extends string>({ etiqueta, opciones, valor, onCambio }: {
  etiqueta: string;
  opciones: [T, string][];
  valor: T;
  onCambio: (v: T) => void;
}) {
  return (
    <div role="group" aria-label={etiqueta} className="inline-flex flex-wrap rounded-lg bg-slate-200/60 p-1">
      {opciones.map(([v, texto]) => (
        <button
          key={v}
          type="button"
          aria-pressed={v === valor}
          onClick={() => onCambio(v)}
          className={cn(
            // 36 px en pantallas táctiles; más compacto con ratón
            'h-9 rounded-md px-3 text-xs font-semibold transition-colors md:h-7',
            v === valor ? 'bg-white text-slate-900 shadow-card' : 'text-slate-600 hover:text-slate-900',
          )}
        >
          {texto}
        </button>
      ))}
    </div>
  );
}

export function Aviso({ error, onReintentar }: { error: string | null; onReintentar?: () => void }) {
  if (!error) return null;
  return (
    <div role="alert" className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
      <span className="flex-1">{error}</span>
      {onReintentar && <Button size="sm" onClick={onReintentar}>Reintentar</Button>}
    </div>
  );
}

export function Cargando() {
  return (
    <div role="status" className="space-y-3 p-5">
      <span className="sr-only">Cargando…</span>
      {[90, 75, 85, 60].map((w) => <div key={w} className="h-4 animate-pulse rounded bg-slate-100 motion-reduce:animate-none" style={{ width: `${w}%` }} />)}
    </div>
  );
}

export function Vacio({ texto }: { texto: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-10 text-center text-sm text-slate-600">
      <Inbox className="h-8 w-8 text-slate-300" aria-hidden="true" />
      {texto}
    </div>
  );
}

export function Tabla({ columnas, filas, vacio = 'Sin datos.', onFila, nombreFila, filaActiva }: {
  columnas: string[];
  filas: ReactNode[][] | null;
  vacio?: ReactNode;
  onFila?: (i: number) => void;
  /** Nombre accesible del botón de cada fila, p. ej. "Abrir folio F123". */
  nombreFila?: (i: number) => string;
  /** Fila resaltada (por ejemplo, la elegida en el nivel anterior). */
  filaActiva?: number;
}) {
  return (
    // `relative` contiene el texto sr-only del encabezado; sin él ensancha la página en móvil
    <div className="relative overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead className="border-b border-slate-200 bg-slate-50/80">
          <tr>
            {columnas.map((c, i) => (
              <th key={`${c}-${i}`} className="whitespace-nowrap px-4 py-2.5 text-left text-xs font-semibold text-slate-600 first:pl-5">
                {c || <span className="sr-only">Acciones</span>}
              </th>
            ))}
            {onFila && <th className="w-8"><span className="sr-only">Abrir</span></th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {filas?.map((fila, i) => (
            <tr
              key={i}
              // El clic en toda la fila es atajo de ratón; con teclado se usa el botón de la primera celda
              onClick={onFila && (() => onFila(i))}
              aria-current={i === filaActiva ? 'true' : undefined}
              className={cn(
                'transition-colors',
                onFila ? 'group cursor-pointer hover:bg-blue-50/50' : 'hover:bg-slate-50/60',
                i === filaActiva && 'bg-blue-100/70 font-semibold hover:bg-blue-100/70 [&>td]:text-blue-900',
              )}
            >
              {fila.map((dato, j) => {
                // Texto largo (nombres, razones sociales): se corta con el valor completo en `title`
                const celda = typeof dato === 'string' ? <span className="block max-w-[16rem] truncate" title={dato}>{dato}</span> : dato;
                return (
                <td key={j} className="whitespace-nowrap px-4 py-3 text-slate-700 first:pl-5 first:font-medium first:text-slate-900">
                  {j === 0 && onFila ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onFila(i);
                      }}
                      aria-label={nombreFila?.(i)}
                      className="-mx-1 rounded px-1 text-left font-medium text-slate-900 group-hover:text-blue-800"
                    >
                      {celda}
                    </button>
                  ) : (
                    celda
                  )}
                </td>
                );
              })}
              {onFila && (
                <td className="pr-3 text-slate-400 group-hover:text-blue-700"><ChevronRight className="h-4 w-4" aria-hidden="true" /></td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {!filas && <Cargando />}
      {filas?.length === 0 && <Vacio texto={vacio} />}
    </div>
  );
}

export function Persona({ nombre, detalle, oscuro = false }: { nombre: string; detalle?: string | null; oscuro?: boolean }) {
  // Primera letra de la primera y la última palabra, sin sufijos como "III" o "Jr."
  const palabras = nombre.trim().split(/\s+/).filter((p) => p && !/^(jr\.?|sr\.?|ii|iii|iv)$/i.test(p));
  const iniciales = [palabras[0], palabras.length > 1 ? palabras[palabras.length - 1] : undefined]
    .map((p) => (p ? Array.from(p)[0] : ''))
    .join('')
    .toUpperCase() || '?';
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <span aria-hidden="true" className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold', oscuro ? 'bg-blue-600 text-white' : 'bg-blue-100 text-blue-800')}>{iniciales}</span>
      <span className="min-w-0">
        <span className={cn('block truncate font-medium', oscuro ? 'text-white' : 'text-slate-900')} title={nombre}>{nombre}</span>
        {detalle && <span className={cn('block truncate text-xs font-normal', oscuro ? 'text-slate-400' : 'text-slate-600')}>{detalle}</span>}
      </span>
    </span>
  );
}

export const ESTADOS: Record<Estado, string> = { proceso: 'En proceso', finalizado: 'Finalizado', 'no terminado': 'No terminado' };

export function EstadoFolio({ estado }: { estado: Estado }) {
  const tono = estado === 'finalizado' ? 'emerald' : estado === 'proceso' ? 'amber' : 'rose';
  return <Badge tone={tono} dot>{ESTADOS[estado]}</Badge>;
}

/** Porcentaje entero; lo que no llega a 1 % se muestra como "<1%" en lugar de un engañoso "0%". */
export const porcentaje = (parte: number, total: number) => {
  if (!total || !parte) return '0%';
  const p = (parte / total) * 100;
  return p < 1 ? '<1%' : `${Math.round(p)}%`;
};

export const fechaHora = (iso: string) => new Date(iso).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' });
export const metros = (m: number | null) => (m === null ? '—' : m < 1000 ? `${m} m` : `${(m / 1000).toFixed(1)} km`);
