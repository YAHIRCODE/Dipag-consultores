import { Building2, ClipboardPaste, FileStack, LayoutDashboard, LogOut, MapPin, Network, Settings, UserCog, type LucideIcon } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Toast } from '../components/ui/Toast';
import { definirAlExpirar, get, token } from './api';
import { Captura } from './pages/Captura';
import { Configuracion } from './pages/Configuracion';
import { Empresas } from './pages/Empresas';
import { Folios } from './pages/Folios';
import { Login, SALIO } from './pages/Login';
import { Panel } from './pages/Panel';
import { Reportes } from './pages/Reportes';
import { Usuarios } from './pages/Usuarios';
import { Persona } from './ui';
import { ROLES, type Perfil } from './types';

type Vista = 'panel' | 'folios' | 'captura' | 'reportes' | 'usuarios' | 'empresas' | 'configuracion';

const MENU: { vista: Vista; texto: string; icono: LucideIcon; visible: (p: Perfil) => boolean }[] = [
  { vista: 'panel', texto: 'Panel', icono: LayoutDashboard, visible: (p) => p.permisos.includes('dashboard') },
  { vista: 'captura', texto: 'Captura', icono: ClipboardPaste, visible: (p) => p.rol === 'tecnico' && p.permisos.includes('captura') },
  { vista: 'folios', texto: 'Folios', icono: FileStack, visible: (p) => p.permisos.includes('folios') },
  { vista: 'reportes', texto: 'Reportes', icono: Network, visible: (p) => p.rol !== 'tecnico' && (p.permisos.includes('reportes') || p.permisos.includes('reportes_avanzados')) },
  { vista: 'usuarios', texto: 'Usuarios y permisos', icono: UserCog, visible: (p) => p.rol === 'admin' },
  { vista: 'empresas', texto: 'Empresas', icono: Building2, visible: (p) => p.rol === 'admin' },
  { vista: 'configuracion', texto: 'Configuración', icono: Settings, visible: (p) => p.rol === 'admin' },
];

export default function App() {
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [cargando, setCargando] = useState(Boolean(token.get()));
  const [vista, setVista] = useState<Vista | null>(null);
  const [centro, setCentro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const cerrarAviso = useCallback(() => setAviso(null), []);

  const salir = useCallback(() => {
    token.clear();
    setPerfil(null);
    setVista(null);
  }, []);

  // Cierre voluntario: no volver a entrar solo por IP en esta pestaña
  const cerrarSesion = useCallback(() => {
    sessionStorage.setItem(SALIO, '1');
    salir();
  }, [salir]);

  const entrar = useCallback(async (mensaje?: string) => {
    try {
      setPerfil(await get<Perfil>('/perfil'));
      if (mensaje) setAviso(mensaje);
    } catch {
      token.clear();
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    definirAlExpirar(salir);
    if (token.get()) void entrar();
  }, [entrar, salir]);

  if (cargando) return <p role="status" className="flex h-full items-center justify-center text-sm text-slate-500">Cargando…</p>;
  if (!perfil) return <Login onEntrar={(m) => void entrar(m)} />;

  const menu = MENU.filter((m) => m.visible(perfil));
  const actual = menu.find((m) => m.vista === vista)?.vista ?? menu[0]?.vista;
  const ir = (v: Vista) => {
    setCentro(null);
    setVista(v);
  };

  const detalle = `${ROLES[perfil.rol]}${perfil.expediente ? ` · ${perfil.expediente}` : ''}`;

  return (
    <div className="flex h-full flex-col bg-canvas md:flex-row">
      {/* En móvil es una barra superior; desde md, un menú lateral */}
      <aside className="flex shrink-0 flex-col bg-brand text-slate-300 md:w-64">
        <div className="flex items-center gap-3 px-4 py-3 md:px-5 md:py-5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
            <MapPin className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="flex-1 leading-tight">
            <div className="text-base font-bold tracking-wide text-white">DIPAG</div>
            <div className="text-xs text-slate-400">Seguimiento</div>
          </div>
          <button type="button" onClick={cerrarSesion} aria-label="Cerrar sesión" className="rounded-lg p-2 hover:bg-white/10 md:hidden">
            <LogOut className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-1 md:flex-col md:overflow-visible md:pt-2">
          {menu.map((m) => (
            <button
              key={m.vista}
              type="button"
              onClick={() => ir(m.vista)}
              title={m.texto}
              aria-current={m.vista === actual ? 'page' : undefined}
              className={`flex h-10 shrink-0 items-center gap-3 whitespace-nowrap rounded-lg px-3 text-sm font-medium transition-colors ${m.vista === actual ? 'bg-blue-600 text-white' : 'hover:bg-white/10 hover:text-white'}`}
            >
              <m.icono className="h-4 w-4 shrink-0" aria-hidden="true" />
              {m.texto}
            </button>
          ))}
        </nav>
        <div className="hidden border-t border-white/10 p-4 md:block">
          <Persona nombre={perfil.nombre} detalle={detalle} oscuro />
          <button type="button" onClick={cerrarSesion} className="mt-3 flex w-full items-center gap-2 rounded-lg px-2 py-2 text-xs font-semibold hover:bg-white/10 hover:text-white">
            <LogOut className="h-4 w-4" aria-hidden="true" /> Cerrar sesión
          </button>
        </div>
      </aside>

      <main className="min-h-0 min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-6xl space-y-5 p-4 sm:p-8">
          {!actual && <p className="text-sm text-slate-500">Tu usuario no tiene permisos asignados. Pide acceso al administrador.</p>}
          {actual === 'panel' && (
            <Panel
              perfil={perfil}
              onCentro={menu.some((m) => m.vista === 'reportes') && perfil.permisos.includes('reportes_avanzados')
                ? (c) => { setCentro(c); setVista('reportes'); }
                : undefined}
            />
          )}
          {actual === 'captura' && <Captura perfil={perfil} onCreado={(m) => { setAviso(m); ir('folios'); }} />}
          {actual === 'folios' && <Folios perfil={perfil} />}
          {actual === 'reportes' && <Reportes perfil={perfil} centroInicial={centro} />}
          {actual === 'usuarios' && <Usuarios onAviso={setAviso} />}
          {actual === 'empresas' && <Empresas onAviso={setAviso} />}
          {actual === 'configuracion' && <Configuracion onAviso={setAviso} />}
        </div>
      </main>
      <Toast message={aviso} onClose={cerrarAviso} />
    </div>
  );
}
