import { Building2, CheckCircle2, ClipboardList, Clock, MapPin, RefreshCw, XCircle } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { cn } from '../../lib/cn';
import { get } from '../api';
import { Aviso, Cargando, Cifra, EstadoFolio, Tabla, Tarjeta, Titulo, Vacio, fechaHora, plural, porcentaje, useDatos } from '../ui';
import type { Estado, Folio, Perfil } from '../types';

// Paleta categórica validada para daltonismo; el orden importa. Igual que `chart` en tailwind.config.js
const COLORES = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac'];
const OTROS = 'Otros centros';
const GRIS = '#94a3b8';

interface Porcion { nombre: string; total: number }

/** Máximo cinco centros más "Otros". En orden alfabético, para que el color no dependa del ranking. */
function agrupar(datos: Porcion[]): Porcion[] {
  const orden = [...datos].sort((a, b) => b.total - a.total);
  const principales = orden.length > 6 ? orden.slice(0, 5) : orden.slice(0, 6);
  const resto = orden.slice(principales.length).reduce((s, d) => s + d.total, 0);
  const lista = principales.sort((a, b) => a.nombre.localeCompare(b.nombre));
  return resto ? [...lista, { nombre: OTROS, total: resto }] : lista;
}

function Pastel({ datos, onCentro }: { datos: Porcion[]; onCentro?: (c: string) => void }) {
  const [activo, setActivo] = useState<string | null>(null);
  const total = datos.reduce((s, d) => s + d.total, 0);
  if (!total) return <Vacio texto="Aún no hay folios." />;

  const porciones = agrupar(datos);
  const color = (d: Porcion, i: number) => (d.nombre === OTROS ? GRIS : (COLORES[i] ?? GRIS));
  const abrir = (n: string) => (onCentro && n !== OTROS ? () => onCentro(n) : undefined);
  const punto = (f: number) => `${100 + 96 * Math.sin(2 * Math.PI * f)} ${100 - 96 * Math.cos(2 * Math.PI * f)}`;
  let inicio = 0;

  return (
    <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-6 p-5 sm:p-6">
      <svg viewBox="0 0 200 200" className="h-56 w-56 shrink-0" role="img" aria-label="Folios por centro de trabajo">
        {porciones.map((d, i) => {
          const desde = inicio;
          inicio += d.total / total;
          const props = {
            fill: color(d, i),
            stroke: '#fff',
            strokeWidth: 2,
            strokeLinejoin: 'round' as const,
            onClick: abrir(d.nombre),
            onMouseEnter: () => setActivo(d.nombre),
            onMouseLeave: () => setActivo(null),
            className: cn('transition-opacity', abrir(d.nombre) && 'cursor-pointer', activo && activo !== d.nombre && 'opacity-35'),
          };
          const ayuda = <title>{`${d.nombre}: ${plural(d.total, 'folio', 'folios')} (${porcentaje(d.total, total)})`}</title>;
          return d.total === total ? (
            <circle key={d.nombre} cx="100" cy="100" r="96" {...props}>{ayuda}</circle>
          ) : (
            <path key={d.nombre} d={`M100 100 L${punto(desde)} A96 96 0 ${d.total / total > 0.5 ? 1 : 0} 1 ${punto(inicio)} Z`} {...props}>{ayuda}</path>
          );
        })}
      </svg>
      <ul className="w-full min-w-0 max-w-md flex-1 basis-64">
        {porciones.map((d, i) => (
          <li key={d.nombre} className="border-b border-slate-100 last:border-0">
            <button
              type="button"
              disabled={!abrir(d.nombre)}
              onClick={abrir(d.nombre)}
              onMouseEnter={() => setActivo(d.nombre)}
              onMouseLeave={() => setActivo(null)}
              onFocus={() => setActivo(d.nombre)}
              onBlur={() => setActivo(null)}
              className={cn('flex w-full items-center gap-3 rounded-md px-2 py-2.5 text-left text-sm', activo === d.nombre && 'bg-slate-50')}
            >
              <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: color(d, i) }} />
              <span className="min-w-0 flex-1 truncate" title={d.nombre}>{d.nombre}</span>
              <span className="font-semibold tabular-nums">{d.total.toLocaleString('es-MX')}</span>
              <span className="w-11 text-right tabular-nums text-slate-600">{porcentaje(d.total, total)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Panel({ perfil, onCentro }: { perfil: Perfil; onCentro?: (c: string) => void }) {
  const conFolios = perfil.permisos.includes('folios');
  const { datos, error, recargar } = useDatos(async () => {
    const [centros, ultimos, limite, folios] = await Promise.all([
      get<{ labels: string[]; data: number[] }>('/dashboard/folios-centro-trabajo'),
      get<Folio[]>('/dashboard/ultimos-folios'),
      get<{ valor: number }>('/configuracion/limite-folios'),
      conFolios ? get<Folio[]>('/folios/listar_folios') : Promise.resolve(null),
    ]);
    return {
      centros: centros.labels.map((nombre, i) => ({ nombre, total: centros.data[i] })),
      ultimos,
      limite: limite.valor,
      folios,
    };
  });

  const folios = datos?.folios;
  const contar = (e: Estado) => folios?.filter((f) => f.status === e).length ?? 0;
  const hoy = new Date().toDateString();
  const mayor = datos?.centros.reduce<Porcion | null>((m, c) => (!m || c.total > m.total ? c : m), null);
  // Un técnico solo recibe sus propios folios
  const alcance = perfil.rol === 'tecnico' ? 'de tus folios' : 'de todos los folios';

  return (
    <>
      <Titulo texto="Panel principal" sub={`Hola, ${perfil.nombre}`}>
        <Button size="sm" onClick={recargar}><RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Actualizar</Button>
      </Titulo>
      <Aviso error={error} onReintentar={recargar} />

      {datos && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {folios ? (
            <>
              <Cifra etiqueta="Folios de hoy" valor={folios.filter((f) => new Date(f.fecha_creacion).toDateString() === hoy).length} nota={`${plural(folios.length, 'folio', 'folios')} en total`} icono={ClipboardList} />
              <Cifra etiqueta="Finalizados" valor={contar('finalizado')} nota={alcance} icono={CheckCircle2} tono="emerald" />
              <Cifra etiqueta="En proceso" valor={contar('proceso')} nota={alcance} icono={Clock} tono="amber" />
              <Cifra etiqueta="No terminados" valor={contar('no terminado')} nota={alcance} icono={XCircle} tono="rose" />
            </>
          ) : (
            <>
              <Cifra etiqueta="Folios registrados" valor={datos.centros.reduce((s, c) => s + c.total, 0)} icono={ClipboardList} />
              <Cifra etiqueta="Centros de trabajo" valor={datos.centros.length} icono={Building2} />
              <Cifra etiqueta="Centro con más folios" valor={mayor?.total ?? 0} nota={mayor?.nombre} icono={MapPin} />
            </>
          )}
        </div>
      )}

      {/* El técnico solo ve sus folios: un pastel de toda la empresa mezclaría dos alcances */}
      {perfil.rol !== 'tecnico' && (
        <Tarjeta titulo="Folios por centro de trabajo" ayuda={onCentro ? 'Haz clic en un centro para ver su reporte' : 'Histórico completo'}>
          {datos ? <Pastel datos={datos.centros} onCentro={onCentro} /> : <Cargando />}
        </Tarjeta>
      )}
      <Tarjeta titulo={`Últimos ${datos?.limite ?? ''} folios del día`}>
        <Tabla
          columnas={['Folio', 'Técnico', 'Empresa', 'Centro', 'Estado', 'Registro']}
          vacio="Hoy todavía no se han capturado folios."
          filas={datos?.ultimos.map((f) => [
            <span className="font-mono">{f.folio_codigo ?? f.id_folio}</span>,
            f.usuario?.nombre ?? '—',
            f.empresa?.nombre ?? '—',
            f.centro_trabajo,
            <EstadoFolio estado={f.status} />,
            fechaHora(f.fecha_creacion),
          ]) ?? null}
        />
      </Tarjeta>
    </>
  );
}
