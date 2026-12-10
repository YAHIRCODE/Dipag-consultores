import { ArrowRight, ClipboardPaste, FlaskConical, Network, ShieldCheck, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { send } from './api';
import { Aviso } from './ui';
import { ROLES, type Rol } from './types';

interface Sesion { accessToken: string; mensaje: string }

const ROLES_DEMO: { rol: Rol; icono: LucideIcon; puede: string }[] = [
  { rol: 'tecnico', icono: ClipboardPaste, puede: 'Captura folios y sigue su trabajo del día' },
  { rol: 'supervisor', icono: Network, puede: 'Panel general y reportes por niveles' },
  { rol: 'admin', icono: ShieldCheck, puede: 'Todo lo anterior, más usuarios, empresas y configuración' },
];

/**
 * Entrada de la demo pública: un clic por rol, sin contraseñas.
 * Solo aparece si la API tiene DEMO_PUBLICO=1; la cuenta de cada rol la decide la API.
 */
export function ProbarDemo({ onEntrar }: { onEntrar: (s: Sesion) => void }) {
  const [entrando, setEntrando] = useState<Rol | null>(null);
  const [error, setError] = useState<string | null>(null);

  const probar = async (rol: Rol) => {
    setEntrando(rol);
    setError(null);
    try {
      onEntrar(await send<Sesion>('POST', '/login-demo', { rol }));
    } catch (e) {
      setError((e as Error).message);
      setEntrando(null);
    }
  };

  return (
    <section aria-labelledby="demo-titulo" className="w-full max-w-sm space-y-3 rounded-2xl border border-blue-200 bg-blue-50/60 p-5">
      <div>
        <h2 id="demo-titulo" className="text-sm font-bold text-blue-950">Probar la demo</h2>
        <p className="text-xs leading-relaxed text-blue-900/80">Entra con un clic como cualquiera de los tres roles. No necesitas contraseña.</p>
      </div>
      <ul className="space-y-2">
        {ROLES_DEMO.map(({ rol, icono: Icono, puede }) => (
          <li key={rol}>
            <button
              type="button"
              onClick={() => void probar(rol)}
              disabled={entrando !== null}
              className="group flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-left shadow-sm transition-[border-color,box-shadow,transform] duration-150 ease-out-strong hover:border-blue-300 hover:shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:cursor-wait disabled:opacity-60 motion-safe:active:scale-[0.98]"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white"><Icono className="h-4 w-4" aria-hidden="true" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-slate-900">{entrando === rol ? 'Entrando…' : `Probar como ${ROLES[rol].toLowerCase()}`}</span>
                <span className="block text-xs text-slate-600">{puede}</span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform duration-150 ease-out-strong group-hover:translate-x-0.5 group-hover:text-blue-600" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <p className="flex items-start gap-2 text-xs text-blue-900/80">
        <FlaskConical className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Demo pública con datos de prueba. Lo que cambies se restaura solo; no escribas datos reales.
      </p>
      <Aviso error={error} />
    </section>
  );
}
