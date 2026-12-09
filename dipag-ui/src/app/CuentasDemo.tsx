import { KeyRound } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Persona, Tarjeta } from './ui';

export interface CuentaDemo {
  rol: 'tecnico' | 'supervisor';
  /** Nombre del técnico, o usuario del supervisor: lo que va en el primer campo del formulario. */
  usuario: string;
  expediente?: string;
  password: string;
  /** Texto de la fila. */
  nombre: string;
  detalle: string;
}

/** Cuentas de la base de demostración (sin la de administrador). Todas comparten contraseña. */
const PASSWORD = 'PruEBaDEM33256';
const CUENTAS: CuentaDemo[] = [
  { rol: 'supervisor', usuario: 'supervisor', password: PASSWORD, nombre: 'Supervisor Demo', detalle: 'Supervisor · usuario supervisor' },
  { rol: 'tecnico', usuario: 'Tecnico Demo', expediente: 'T-001', password: PASSWORD, nombre: 'Tecnico Demo', detalle: 'Técnico · T-001' },
  { rol: 'tecnico', usuario: 'Laura Méndez', expediente: 'T-002', password: PASSWORD, nombre: 'Laura Méndez', detalle: 'Técnico · T-002' },
  { rol: 'tecnico', usuario: 'Carlos Rojas', expediente: 'T-003', password: PASSWORD, nombre: 'Carlos Rojas', detalle: 'Técnico · T-003' },
];

/**
 * Atajo para la demo: "Usar" rellena el formulario del login, no lo envía.
 * Solo existe si la compilación trae VITE_DEMO_ACCOUNTS=true; con otro valor
 * Vite elimina este código, y la contraseña, del paquete.
 */
export function CuentasDemo({ onUsar }: { onUsar: (cuenta: CuentaDemo) => void }) {
  if (import.meta.env.VITE_DEMO_ACCOUNTS !== 'true') return null;
  return (
    <Tarjeta
      titulo="Cuentas de prueba"
      ayuda="Datos de demostración, no reales."
      acciones={<KeyRound className="h-4 w-4 text-slate-400" aria-hidden="true" />}
      className="w-full max-w-sm"
    >
      <ul className="divide-y divide-slate-100">
        {CUENTAS.map((c) => (
          <li key={`${c.rol}-${c.usuario}`} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
            <Persona nombre={c.nombre} detalle={c.detalle} />
            <Button size="sm" aria-label={`Usar la cuenta de ${c.nombre}`} onClick={() => onUsar(c)}>Usar</Button>
          </li>
        ))}
      </ul>
    </Tarjeta>
  );
}
