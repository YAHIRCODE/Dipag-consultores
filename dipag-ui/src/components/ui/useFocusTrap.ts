import { useEffect, type RefObject } from 'react';

const ENFOCABLES =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Mantiene el foco dentro de un diálogo: lo mueve al abrir (a `inicial` o al primer campo),
 * no deja salir con Tab y lo devuelve al control que lo abrió al cerrar.
 */
export function useFocusTrap(caja: RefObject<HTMLElement>, inicial?: RefObject<HTMLElement>) {
  useEffect(() => {
    const previo = document.activeElement as HTMLElement | null;
    const nodo = caja.current;
    if (!nodo) return;
    const campo = nodo.querySelector<HTMLElement>('input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled])');
    (inicial?.current ?? campo ?? nodo).focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const lista = [...nodo.querySelectorAll<HTMLElement>(ENFOCABLES)].filter((el) => el.offsetParent !== null);
      if (!lista.length) return e.preventDefault();
      const primero = lista[0];
      const ultimo = lista[lista.length - 1];
      if (e.shiftKey && (document.activeElement === primero || document.activeElement === nodo)) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault();
        primero.focus();
      }
    };
    nodo.addEventListener('keydown', onKey);
    return () => {
      nodo.removeEventListener('keydown', onKey);
      if (previo?.isConnected) previo.focus();
    };
  }, [caja, inicial]);
}
