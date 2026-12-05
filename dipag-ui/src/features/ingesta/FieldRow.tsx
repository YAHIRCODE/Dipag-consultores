import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

interface FieldRowProps {
  label: string;
  htmlFor?: string;
  /** 0 a 1. 0 se muestra como "No detectado". */
  confidence: number;
  children: ReactNode;
}

export function FieldRow({ label, htmlFor, confidence, children }: FieldRowProps) {
  const found = confidence > 0;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={htmlFor} className="text-xs uppercase tracking-wider text-slate-500">
          {label}
        </label>
        <span className={cn('text-xs tabular-nums', found ? 'text-slate-400' : 'text-amber-700')}>
          {found ? `${Math.round(confidence * 100)}%` : 'No detectado'}
        </span>
      </div>
      {children}
    </div>
  );
}

export const INPUT_CLASS =
  'h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-sm text-slate-900 transition-colors duration-150 placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-800';
