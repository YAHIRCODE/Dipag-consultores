import { Check, Plus } from 'lucide-react';
import { cn } from '../../lib/cn';

interface ChipProps {
  label: string;
  /** Chip de selección: marcado / sin marcar. */
  selected?: boolean;
  /** Chip de sugerencia: borde punteado y signo +, al pulsarlo se aplica. */
  suggestion?: boolean;
  disabled?: boolean;
  /** Por qué está desactivado. */
  title?: string;
  count?: number;
  onClick: () => void;
}

export function Chip({ label, selected = false, suggestion = false, disabled = false, title, count, onClick }: ChipProps) {
  const marcado = selected && !disabled;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-pressed={suggestion ? undefined : marcado}
      className={cn(
        'inline-flex h-8 max-w-full items-center gap-1.5 rounded-full border px-3 text-xs font-semibold',
        'transition-[color,background-color,border-color,transform] duration-150 ease-out-strong motion-safe:active:scale-[0.97]',
        'disabled:cursor-not-allowed disabled:border-dashed disabled:bg-slate-50 disabled:text-slate-400 disabled:active:scale-100',
        suggestion
          ? 'border-dashed border-slate-300 bg-white text-slate-600 hover:border-slate-400 hover:bg-slate-50'
          : marcado
            ? 'border-blue-600 bg-blue-50 text-blue-800'
            : 'border-slate-200 bg-white text-slate-600 enabled:hover:border-slate-300 enabled:hover:bg-slate-50',
      )}
    >
      {suggestion && <Plus className="h-3 w-3 shrink-0" aria-hidden="true" />}
      {!suggestion && marcado && <Check className="h-3 w-3 shrink-0" aria-hidden="true" />}
      <span className="truncate">{label}</span>
      {count !== undefined && (
        <span className={cn('tabular-nums', marcado && !suggestion ? 'text-blue-700' : 'text-slate-500')}>{count}</span>
      )}
    </button>
  );
}
