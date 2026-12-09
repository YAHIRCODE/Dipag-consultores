import { ClipboardPaste, FileSpreadsheet, MapPin, MonitorSmartphone } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { FormField, INPUT_BASE } from '../../components/ui/FormField';
import { send, token } from '../api';
import { CuentasDemo, type CuentaDemo } from '../CuentasDemo';
import { Aviso, Segmentos } from '../ui';
import { ROLES, type Rol } from '../types';

interface Sesion { accessToken: string; mensaje: string }
type AccesoIp = { disponible: boolean; registrado?: boolean } & Partial<Sesion>;
// 'equipo' = registro por IP; los demás son accesos con contraseña
type Modo = 'equipo' | Rol;

/** Marca que la persona cerró sesión, para no volver a entrar sola. */
export const SALIO = 'dipag.salio';

export function Login({ onEntrar }: { onEntrar: (mensaje: string) => void }) {
  const [porIp, setPorIp] = useState<AccesoIp | null>(null);
  const [modo, setModo] = useState<Modo>('equipo');
  const [usuario, setUsuario] = useState('');
  const [expediente, setExpediente] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const consultado = useRef(false);
  const botonEntrar = useRef<HTMLButtonElement>(null);

  const entrar = (s: Sesion) => {
    sessionStorage.removeItem(SALIO);
    token.set(s.accessToken);
    onEntrar(s.mensaje);
  };

  useEffect(() => {
    if (consultado.current) return;
    consultado.current = true;
    send<AccesoIp>('POST', '/acceso-ip', {}).then(
      (r) => {
        if (r.registrado && !sessionStorage.getItem(SALIO)) return entrar(r as Sesion);
        setPorIp(r);
        if (!r.disponible) setModo('tecnico');
      },
      (e: Error) => {
        setPorIp({ disponible: false });
        setModo('tecnico');
        setError(e.message);
      },
    );
  }, []);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      const [ruta, cuerpo] =
        modo === 'equipo'
          ? ['/acceso-ip/registrar', { nombre: usuario, expediente }]
          : modo === 'tecnico'
            ? ['/login-tecnico', { nombre: usuario, expediente, password }]
            : [`/login-${modo}`, { username: usuario, password }];
      entrar(await send<Sesion>('POST', ruta as string, cuerpo));
    } catch (err) {
      setError((err as Error).message);
      setEnviando(false);
    }
  };

  const cambiar = (m: Modo) => {
    setModo(m);
    setUsuario('');
    setPassword('');
    setError(null);
  };

  // Rellena el formulario con una cuenta de prueba; entrar sigue siendo decisión de la persona
  const usarCuenta = (c: CuentaDemo) => {
    setModo(c.rol);
    setUsuario(c.usuario);
    setExpediente(c.expediente ?? '');
    setPassword(c.password);
    setError(null);
    // El foco pasa a "Entrar": con teclado basta Enter, y en móvil el formulario queda a la vista
    setTimeout(() => botonEntrar.current?.focus(), 0);
  };

  const conNombre = modo === 'equipo' || modo === 'tecnico';
  const reconocido = modo === 'equipo' && porIp?.registrado;

  const modos: Modo[] = porIp?.disponible ? ['equipo', 'admin'] : ['tecnico', 'supervisor', 'admin'];

  return (
    <div className="flex min-h-full">
      <div className="hidden w-1/2 flex-col justify-between bg-brand p-12 text-slate-300 lg:flex">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600 text-white"><MapPin className="h-5 w-5" aria-hidden="true" /></span>
          <span className="text-lg font-bold tracking-wide text-white">DIPAG</span>
        </div>
        <div className="max-w-md space-y-8">
          <p className="text-4xl font-bold leading-tight tracking-tight text-white">Seguimiento de técnicos en campo</p>
          <ul className="space-y-4 text-sm">
            {([
              [ClipboardPaste, 'Captura de folios a partir de una cadena de texto'],
              [MonitorSmartphone, 'Calificador de zona por georreferencia'],
              [FileSpreadsheet, 'Reportes por niveles, exportables a Excel, CSV y PDF'],
            ] as const).map(([Icono, texto]) => (
              <li key={texto} className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-blue-300"><Icono className="h-4 w-4" aria-hidden="true" /></span>
                {texto}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-slate-400">Sistema de seguimiento operativo</p>
      </div>

      <main className="flex flex-1 flex-col items-center justify-center gap-4 p-4 sm:p-8">
        <div className="w-full max-w-sm space-y-5 rounded-2xl border border-slate-200/80 bg-white p-7 shadow-card">
          <div>
            <p className="mb-1 flex items-center gap-2 text-sm font-bold tracking-wide text-blue-700 lg:hidden"><MapPin className="h-4 w-4" aria-hidden="true" />DIPAG</p>
            <h1 className="text-xl font-bold tracking-tight">Bienvenido</h1>
            <p className="text-sm text-slate-600">Identifícate para continuar</p>
          </div>
          {!porIp ? (
            <p role="status" className="text-sm text-slate-600">Validando este equipo…</p>
          ) : (
            <>
              <Segmentos
                etiqueta="Tipo de acceso"
                valor={modo}
                onCambio={cambiar}
                opciones={modos.map((m) => [m, m === 'equipo' ? 'Técnico / Supervisor' : ROLES[m]])}
              />
              {reconocido ? (
                <div className="space-y-3">
                  <p className="rounded-lg bg-blue-50 px-4 py-3 text-sm text-blue-900">{porIp.mensaje}</p>
                  <Button variant="primary" className="w-full" onClick={() => entrar(porIp as Sesion)}>Entrar</Button>
                </div>
              ) : (
                <form onSubmit={(e) => void enviar(e)} className="space-y-4">
                  {modo === 'equipo' && (
                    <p className="text-xs leading-relaxed text-slate-600">Primera vez en este equipo: escribe tu nombre y expediente. Las siguientes veces entrarás directo.</p>
                  )}
                  <FormField id="l-usuario" label={conNombre ? 'Nombre' : 'Usuario'}>
                    <input id="l-usuario" required className={INPUT_BASE} value={usuario} onChange={(e) => setUsuario(e.target.value)} autoComplete="username" />
                  </FormField>
                  {conNombre && (
                    <FormField id="l-exp" label="Expediente">
                      <input id="l-exp" required className={INPUT_BASE} value={expediente} onChange={(e) => setExpediente(e.target.value)} />
                    </FormField>
                  )}
                  {modo !== 'equipo' && (
                    <FormField id="l-pass" label="Contraseña">
                      <input id="l-pass" required type="password" className={INPUT_BASE} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
                    </FormField>
                  )}
                  <Button ref={botonEntrar} variant="primary" type="submit" disabled={enviando} className="w-full">
                    {modo === 'equipo' ? 'Registrar este equipo' : 'Entrar'}
                  </Button>
                </form>
              )}
              <Aviso error={error} />
            </>
          )}
        </div>
        {/* Con acceso por IP no hay pestañas con contraseña a las que llevar los datos */}
        {porIp && !porIp.disponible && <CuentasDemo onUsar={usarCuenta} />}
      </main>
    </div>
  );
}
