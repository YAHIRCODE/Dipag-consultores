import { MapPin, SearchX } from 'lucide-react';
import { StatusBadge } from '../../components/ui/Badge';
import { Skeleton } from '../../components/ui/Skeleton';
import { formatDateTime } from '../../lib/format';
import type { Folio } from '../../types';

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

export function FoliosTable({ rows, loading, pageSize, showTecnico, onSelect }: FoliosTableProps) {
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
