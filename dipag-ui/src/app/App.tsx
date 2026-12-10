import { Building2, ClipboardPaste, FileStack, FlaskConical, LayoutDashboard, ListChecks, LogOut, MapPin, Network, Repeat, Settings, UserCog, type LucideIcon } from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Toast, type Tono } from '../components/ui/Toast';
import { definirAlExpirar, get, token } from './api';
import { Captura } from './pages/Captura';
import { Folios } from './pages/Folios';
import { Login, SALIO } from './pages/Login';
import { MiTrabajo } from './pages/MiTrabajo';
import { Panel } from './pages/Panel';
import { Cargando, Persona, type Avisar } from './ui';
import { ROLES, type Perfil } from './types';

// Pantallas de administración: se descargan solo cuando alguien las abre
const Reportes = lazy(() => import('./pages/Reportes').then((m) => ({ default: m.Reportes })));
const Usuarios = lazy(() => import('./pages/Usuarios').then((m) => ({ default: m.Usuarios })));
const Empresas = lazy(() => import('./pages/Empresas').then((m) => ({ default: m.Empresas })));
const Configuracion = lazy(() => import('./pages/Configuracion').then((m) => ({ default: m.Configuracion })));

type Vista = 'panel' | 'trabajo' | 'folios' | 'captura' | 'reportes' | 'usuarios' | 'empresas' | 'configuracion';

const MENU: { vista: Vista; texto: string; icono: LucideIcon; visible: (p: Perfil) => boolean }[] = [
  // El Panel general es de administrador y supervisor; el técnico tiene "Mi trabajo", solo con lo suyo
  { vista: 'panel', texto: 'Panel', icono: LayoutDashboard, visible: (p) => p.rol !== 'tecnico' && p.permisos.includes('dashboard') },
  { vista: 'trabajo', texto: 'Mi trabajo', icono: ListChecks, visible: (p) => p.rol === 'tecnico' && p.permisos.includes('folios') },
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
  const [folioAbierto, setFolioAbierto] = useState<number | null>(null);
  const [aviso, setAviso] = useState<{ texto: string; tono: Tono } | null>(null);
  const cerrarAviso = useCallback(() => setAviso(null), []);
  const avisar = useCallback<Avisar>((texto, tono = 'exito') => setAviso({ texto, tono }), []);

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
      if (mensaje) avisar(mensaje);
    } catch {
      token.clear();
    } finally {
      setCargando(false);
    }
  }, [avisar]);

  useEffect(() => {
    definirAlExpirar(salir);
    if (token.get()) void entrar();
  }, [entrar, salir]);

  if (cargando) return <p role="status" className="flex h-full items-center justify-center text-sm text-slate-600">Cargando…</p>;
  if (!perfil) return <Login onEntrar={(m) => void entrar(m)} />;

  const menu = MENU.filter((m) => m.visible(perfil));
  // El técnico entra a "Mi trabajo": lo que le falta por terminar
  const inicial = menu.find((m) => m.vista === 'trabajo')?.vista ?? menu.find((m) => m.vista === 'captura')?.vista ?? menu[0]?.vista;
  const actual = menu.find((m) => m.vista === vista)?.vista ?? inicial;
  const ir = (v: Vista) => {
    setCentro(null);
    setFolioAbierto(null);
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
          <button type="button" onClick={cerrarSesion} aria-label="Cerrar sesión" className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-white/10 md:hidden">
            <LogOut className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="relative md:flex-1">
          <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:overflow-visible md:pt-2">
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
          {/* En móvil el menú se desplaza de lado: el degradado avisa que hay más opciones */}
          <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-brand md:hidden" aria-hidden="true" />
        </div>
        <div className="hidden border-t border-white/10 p-4 md:block">
          <Persona nombre={perfil.nombre} detalle={detalle} oscuro />
          <button type="button" onClick={cerrarSesion} className="mt-3 flex h-9 w-full items-center gap-2 rounded-lg px-2 text-xs font-semibold hover:bg-white/10 hover:text-white">
            <LogOut className="h-4 w-4" aria-hidden="true" /> Cerrar sesión
          </button>
        </div>
      </aside>

      <main className="min-h-0 min-w-0 flex-1 overflow-y-auto">
        {perfil.demo && (
          <div role="note" className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-950 sm:px-8">
            <FlaskConical className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <p className="min-w-0 flex-1"><span className="font-semibold">Demo con datos de prueba.</span> Estás como {ROLES[perfil.rol].toLowerCase()}; los cambios se restauran solos.</p>
            <button type="button" onClick={cerrarSesion} className="flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 text-xs font-semibold text-amber-950 transition-colors hover:bg-amber-100 motion-safe:active:scale-[0.97]">
              <Repeat className="h-3.5 w-3.5" aria-hidden="true" /> Cambiar de rol
            </button>
          </div>
        )}
        <div className="mx-auto max-w-6xl space-y-5 p-4 sm:p-8">
          {!actual && <p className="text-sm text-slate-600">Tu usuario no tiene permisos asignados. Pide acceso al administrador.</p>}
          <Suspense fallback={<Cargando />}>
            {actual === 'panel' && (
              <Panel
                perfil={perfil}
                onCentro={menu.some((m) => m.vista === 'reportes') && perfil.permisos.includes('reportes_avanzados')
                  ? (c) => { setCentro(c); setVista('reportes'); }
                  : undefined}
              />
            )}
            {actual === 'trabajo' && (
              <MiTrabajo
                perfil={perfil}
                onAbrir={(id) => { setFolioAbierto(id); setVista('folios'); }}
                onCapturar={perfil.permisos.includes('captura') ? () => ir('captura') : undefined}
              />
            )}
            {actual === 'captura' && <Captura perfil={perfil} onCreado={(m) => { avisar(m); ir('folios'); }} />}
            {actual === 'folios' && <Folios perfil={perfil} onAviso={avisar} abrirId={folioAbierto} />}
            {actual === 'reportes' && <Reportes perfil={perfil} centroInicial={centro} onAviso={avisar} />}
            {actual === 'usuarios' && <Usuarios onAviso={avisar} soloLectura={perfil.demo} />}
            {actual === 'empresas' && <Empresas onAviso={avisar} soloLectura={perfil.demo} />}
            {actual === 'configuracion' && <Configuracion onAviso={avisar} demo={perfil.demo} />}
          </Suspense>
        </div>
      </main>
      <Toast message={aviso?.texto ?? null} tone={aviso?.tono} onClose={cerrarAviso} />
    </div>
  );
}
