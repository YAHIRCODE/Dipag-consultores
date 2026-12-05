import { ChevronRight, Inbox, type LucideIcon } from 'lucide-react';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { cn } from '../lib/cn';
import type { Estado } from './types';

/** Carga datos de la API y permite recargarlos. `clave` vuelve a pedirlos al cambiar. */
export function useDatos<T>(cargar: () => Promise<T>, clave = '') {
  const [datos, setDatos] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [vuelta, setVuelta] = useState(0);
  useEffect(() => {
    let vigente = true;
    setDatos(null);
    setError(null);
    cargar().then(
      (d) => vigente && setDatos(d),
      (e: Error) => vigente && setError(e.message),
    );
    return () => {
      vigente = false;
    };
    // cargar se recrea en cada render; la dependencia real es `clave`
  }, [clave, vuelta]);
  const recargar = useCallback(() => setVuelta((v) => v + 1), []);
  return { datos, error, recargar };
}

export function Titulo({ texto, sub, children }: { texto: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pb-1">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">{texto}</h1>
        {sub && <p className="mt-0.5 text-sm text-slate-500">{sub}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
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
    <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-card">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm text-slate-500">{etiqueta}</p>
        <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', tonos[tono])}>
          <Icono className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      <p className="text-3xl font-semibold tracking-tight text-slate-900">{valor}</p>
      {nota && <p className="mt-1 truncate text-xs text-slate-500">{nota}</p>}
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
          className={cn('h-7 rounded-md px-3 text-xs font-semibold transition-colors', v === valor ? 'bg-white text-slate-900 shadow-card' : 'text-slate-600 hover:text-slate-900')}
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
      {[90, 75, 85, 60].map((w) => <div key={w} className="h-4 animate-pulse rounded bg-slate-100" style={{ width: `${w}%` }} />)}
    </div>
  );
}

export function Vacio({ texto }: { texto: string }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-10 text-sm text-slate-500">
      <Inbox className="h-8 w-8 text-slate-300" aria-hidden="true" />
      {texto}
    </div>
  );
}

export function Tabla({ columnas, filas, vacio = 'Sin datos.', onFila }: {
  columnas: string[];
  filas: ReactNode[][] | null;
  vacio?: string;
  onFila?: (i: number) => void;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead className="border-b border-slate-200 bg-slate-50/80">
          <tr>
            {columnas.map((c) => (
              <th key={c} className="whitespace-nowrap px-4 py-2.5 text-left text-xs font-semibold text-slate-500 first:pl-5">{c}</th>
            ))}
            {onFila && <th className="w-8"><span className="sr-only">Abrir</span></th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {filas?.map((fila, i) => (
            <tr
              key={i}
              onClick={onFila && (() => onFila(i))}
              onKeyDown={onFila && ((e) => e.key === 'Enter' && onFila(i))}
              tabIndex={onFila ? 0 : undefined}
              className={cn('transition-colors', onFila ? 'group cursor-pointer hover:bg-blue-50/50' : 'hover:bg-slate-50/60')}
            >
              {fila.map((celda, j) => (
                <td key={j} className="whitespace-nowrap px-4 py-3 text-slate-700 first:pl-5 first:font-medium first:text-slate-900">{celda}</td>
              ))}
              {onFila && (
                <td className="pr-3 text-slate-300 group-hover:text-blue-700"><ChevronRight className="h-4 w-4" aria-hidden="true" /></td>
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
  const iniciales = nombre.split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
  return (
    <span className="flex items-center gap-2.5">
      <span aria-hidden="true" className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold', oscuro ? 'bg-blue-600 text-white' : 'bg-blue-100 text-blue-800')}>{iniciales}</span>
      <span>
        <span className={cn('block font-medium', oscuro ? 'text-white' : 'text-slate-900')}>{nombre}</span>
        {detalle && <span className={cn('block text-xs font-normal', oscuro ? 'text-slate-400' : 'text-slate-500')}>{detalle}</span>}
      </span>
    </span>
  );
}

export const ESTADOS: Record<Estado, string> = { proceso: 'En proceso', finalizado: 'Finalizado', 'no terminado': 'No terminado' };

export function EstadoFolio({ estado }: { estado: Estado }) {
  const tono = estado === 'finalizado' ? 'emerald' : estado === 'proceso' ? 'amber' : 'rose';
  return <Badge tone={tono} dot>{ESTADOS[estado]}</Badge>;
}

export const fechaHora = (iso: string) => new Date(iso).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' });
export const metros = (m: number | null) => (m === null ? '—' : m < 1000 ? `${m} m` : `${(m / 1000).toFixed(1)} km`);
