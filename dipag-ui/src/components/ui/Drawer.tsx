import { X } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { cn } from '../../lib/cn';
import { useFocusTrap } from './useFocusTrap';

interface DrawerProps {
  title: ReactNode;
  subtitle?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}

const SALIDA_MS = 200;

/** Panel lateral derecho (≈640 px). Se cierra con Esc, clic en el fondo o el botón. */
export function Drawer({ title, subtitle, onClose, children }: DrawerProps) {
  const titleId = useId();
  const caja = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [shown, setShown] = useState(false);
  useFocusTrap(caja, closeRef);

  // La salida es más corta que la entrada y desmonta al terminar
  const cerrar = useCallback(() => {
    setShown(false);
    setTimeout(onClose, SALIDA_MS);
  }, [onClose]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setShown(true));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cerrar();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKey);
    };
  }, [cerrar]);

  return (
    <div className="fixed inset-0 z-50 !m-0">
      <div
        className={cn('absolute inset-0 bg-slate-900/40 transition-opacity duration-200', shown ? 'opacity-100' : 'opacity-0')}
        onClick={cerrar}
        aria-hidden="true"
      />
      <aside
        ref={caja}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn(
          'absolute inset-y-0 right-0 flex w-full max-w-[640px] flex-col bg-white shadow-pop outline-none',
          'transition-[transform,opacity] motion-reduce:transition-opacity',
          shown
            ? 'translate-x-0 opacity-100 duration-300 ease-drawer'
            : 'translate-x-full opacity-100 duration-200 ease-out-strong motion-reduce:translate-x-0 motion-reduce:opacity-0',
        )}
      >
        <header className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <h2 id={titleId} className="flex flex-wrap items-center gap-2 text-base font-semibold text-slate-900">{title}</h2>
            {subtitle && <div className="mt-0.5 text-sm text-slate-600">{subtitle}</div>}
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={cerrar}
            aria-label="Cerrar detalle"
            className="-m-1 rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">{children}</div>
      </aside>
    </div>
  );
}
