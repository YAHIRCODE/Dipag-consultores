import { useCallback, useMemo, useState } from 'react';
import { AppLayout } from './components/layout/AppLayout';
import { zonaLabel } from './components/layout/Header';
import { Toast } from './components/ui/Toast';
import { NAV_ITEMS } from './config/nav';
import { useSession } from './context/SessionContext';
import { Dashboard } from './features/dashboard/Dashboard';
import DashboardOperativo from './features/dashboard/DashboardOperativo';
import { EmpresasPage } from './features/admin/EmpresasPage';
import { UsuariosPage } from './features/admin/UsuariosPage';
import { FolioDetalle } from './features/folios/FolioDetalle';
import { ReportesPage } from './features/reportes/ReportesPage';
import { IngestaPage } from './features/ingesta/IngestaPage';
import { useFolios } from './hooks/useFolios';
import { ZONAS, type View, type Zona, type ZonaContext } from './types';

export default function App() {
  const { user } = useSession();
  const { folios, loading, error, reload, create, update } = useFolios();
  const [selected, setView] = useState<View | null>(null);
  const [zona, setZona] = useState<ZonaContext>('todas');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  // Alcance de datos: el técnico solo ve sus folios; supervisor y admin ven todo; la zona filtra por contexto.
  const scoped = useMemo(
    () =>
      folios.filter(
        (f) => (zona === 'todas' || f.zona === zona) && (user.role !== 'tecnico' || f.tecnico === user.nombre),
      ),
    [folios, zona, user.role, user.nombre],
  );

  // Pantalla de inicio: el Dashboard para admin y supervisor; "Mis folios" para el técnico.
  // Si el rol activo no tiene acceso a la vista elegida (p. ej. al cambiar de rol), vuelve al inicio.
  const selectedFolio = useMemo(() => scoped.find((f) => f.id === selectedId) ?? null, [scoped, selectedId]);
  const closeDetalle = useCallback(() => setSelectedId(null), []);
  const navigate = useCallback((v: View) => {
    setSelectedId(null);
    setView(v);
  }, []);

  const home: View = user.role === 'tecnico' ? 'folios' : 'operativo';
  const view: View = NAV_ITEMS.some((i) => i.view === selected && i.roles.includes(user.role)) ? (selected as View) : home;

  const navItem = NAV_ITEMS.find((i) => i.view === view);
  const pageLabel = navItem ? navItem.label[user.role] : '';
  const breadcrumbs = ['DIPAG', zonaLabel(zona), pageLabel];
  const captureZona: Zona = zona === 'todas' ? ZONAS[0] : zona;

  return (
    <>
      <AppLayout
        role={user.role}
        userName={user.nombre}
        view={view}
        onNavigate={navigate}
        breadcrumbs={breadcrumbs}
        zona={zona}
        onZona={setZona}
      >
        {view === 'folios' && (
          <Dashboard folios={scoped} loading={loading} error={error} role={user.role}
            onReload={reload}
            onSelect={(f) => setSelectedId(f.id)}
          />
        )}
        {view === 'reportes' && <ReportesPage folios={scoped} loading={loading} onSelect={(f) => setSelectedId(f.id)} />}
        {view === 'empresas' && <EmpresasPage folios={folios} onNotify={setToast} />}
        {view === 'usuarios' && <UsuariosPage onNotify={setToast} />}
        {view === 'operativo' && <DashboardOperativo apiUrl={import.meta.env.VITE_API_URL ?? ''} />}
        {view === 'ingesta' && (
          <IngestaPage
            tecnico={user.nombre}
            zona={captureZona}
            onCreate={create}
            onCreated={(f) => {
              setToast(`Folio ${f.folio} creado y asignado a ${f.tecnico}.`);
              navigate('folios');
            }}
          />
        )}
      </AppLayout>
      {selectedFolio && <FolioDetalle folio={selectedFolio} onClose={closeDetalle} onUpdate={update} />}
      <Toast message={toast} onClose={closeToast} />
    </>
  );
}
