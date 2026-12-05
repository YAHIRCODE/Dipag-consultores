import { Check, Plus } from 'lucide-react';
import { cn } from '../../lib/cn';

interface ChipProps {
  label: string;
  /** Chip de selección: marcado / sin marcar. */
  selected?: boolean;
  /** Chip de sugerencia: borde punteado y signo +, al pulsarlo se aplica. */
  suggestion?: boolean;
  count?: number;
  onClick: () => void;
}

export function Chip({ label, selected = false, suggestion = false, count, onClick }: ChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={suggestion ? undefined : selected}
      className={cn(
        'inline-flex h-8 max-w-full items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors duration-150 ease-out',
        suggestion
          ? 'border-dashed border-slate-300 bg-white text-slate-600 hover:border-slate-400 hover:bg-slate-50'
          : selected
            ? 'border-blue-600 bg-blue-50 text-blue-800'
            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50',
      )}
    >
      {suggestion && <Plus className="h-3 w-3 shrink-0" aria-hidden="true" />}
      {!suggestion && selected && <Check className="h-3 w-3 shrink-0" aria-hidden="true" />}
      <span className="truncate">{label}</span>
      {count !== undefined && (
        <span className={cn('tabular-nums', selected && !suggestion ? 'text-blue-600' : 'text-slate-400')}>{count}</span>
      )}
    </button>
  );
}
