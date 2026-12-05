import { AlertTriangle, CheckCircle2, Clock, FileStack, RefreshCw, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { Chip } from '../../components/ui/Chip';
import { KpiCard } from '../../components/ui/KpiCard';
import { Pagination } from '../../components/ui/Pagination';
import { formatLongDate, isToday } from '../../lib/format';
import { STATUS_LABEL, type Folio, type FolioStatus, type Role } from '../../types';
import { ExportMenu } from './ExportMenu';
import { FoliosTable } from './FoliosTable';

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

export function Dashboard({ folios, loading, error, role, onReload, onSelect }: DashboardProps) {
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
