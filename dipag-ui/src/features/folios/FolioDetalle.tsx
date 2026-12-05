import { Check, Copy, ExternalLink, FileText, Home, LocateFixed, Plus, Smartphone, X, type LucideIcon } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Badge, StatusBadge } from '../../components/ui/Badge';
import { Drawer } from '../../components/ui/Drawer';
import { cn } from '../../lib/cn';
import { formatDateTime } from '../../lib/format';
import { distanciaKm } from '../../lib/reportes';
import type { EstadoEditable, Folio, FolioPatch, Ubicacion } from '../../types';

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

export function FolioDetalle({ folio, onClose, onUpdate }: FolioDetalleProps) {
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
