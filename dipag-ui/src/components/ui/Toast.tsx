import { useEffect } from 'react';
import { CheckCircle2, CircleAlert, X } from 'lucide-react';
import { cn } from '../../lib/cn';

export type Tono = 'exito' | 'error';

interface ToastProps {
  message: string | null;
  tone?: Tono;
  onClose: () => void;
}

export function Toast({ message, tone = 'exito', onClose }: ToastProps) {
  useEffect(() => {
    if (!message) return;
    // Un error se lee con más calma
    const t = setTimeout(onClose, tone === 'error' ? 7000 : 3500);
    return () => clearTimeout(t);
  }, [message, tone, onClose]);

  const error = tone === 'error';
  return (
    // La región viva queda montada siempre para que el lector de pantalla anuncie cada aviso
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex justify-end sm:left-auto">
      {message && (
        <div
          key={message}
          role={error ? 'alert' : undefined}
          className={cn(
            'pointer-events-auto flex w-full max-w-sm animate-toast-in items-start gap-2.5 rounded-xl border bg-white p-4 text-sm text-slate-700 shadow-pop motion-reduce:animate-fade-in',
            error ? 'border-rose-200' : 'border-slate-200',
          )}
        >
          {error ? (
            <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          )}
          <span className="flex-1">{message}</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar aviso"
            className="-m-1.5 rounded-md p-1.5 text-slate-500 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-800"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
