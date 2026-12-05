import type { LucideIcon } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Skeleton } from './Skeleton';

type KpiTone = 'neutral' | 'amber' | 'emerald' | 'rose';

const ICON_TONE: Record<KpiTone, string> = {
  neutral: 'bg-slate-100 text-slate-600',
  amber: 'bg-amber-50 text-amber-700',
  emerald: 'bg-emerald-50 text-emerald-700',
  rose: 'bg-rose-50 text-rose-700',
};

interface KpiCardProps {
  label: string;
  value: number;
  hint: string;
  icon: LucideIcon;
  tone?: KpiTone;
  loading?: boolean;
}

export function KpiCard({ label, value, hint, icon: Icon, tone = 'neutral', loading }: KpiCardProps) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs uppercase tracking-wider text-slate-500">{label}</span>
        <span className={cn('flex h-7 w-7 items-center justify-center rounded-md', ICON_TONE[tone])}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      {loading ? (
        <>
          <Skeleton className="mt-3 h-8 w-16" />
          <Skeleton className="mt-2 h-3.5 w-32" />
        </>
      ) : (
        <>
          <div className="mt-2 text-3xl font-semibold tabular-nums leading-none text-slate-900">{value}</div>
          <p className="mt-2 text-xs text-slate-500">{hint}</p>
        </>
      )}
    </div>
  );
}
