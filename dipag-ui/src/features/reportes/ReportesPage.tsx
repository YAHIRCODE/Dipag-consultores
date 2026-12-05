import { ChevronRight, Home } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Chip } from '../../components/ui/Chip';
import { Pagination } from '../../components/ui/Pagination';
import { Skeleton } from '../../components/ui/Skeleton';
import { formatLongDate, isToday } from '../../lib/format';
import { agrupar, porcentaje, type CampoAgrupacion, type Grupo } from '../../lib/reportes';
import type { Folio } from '../../types';
import { ExportMenu } from '../dashboard/ExportMenu';
import { FoliosTable } from '../dashboard/FoliosTable';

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

export function ReportesPage({ folios, loading, onSelect }: ReportesPageProps) {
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
