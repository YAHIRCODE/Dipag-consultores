import { useEffect, useState, type ReactNode } from 'react';
import type { Role, View, ZonaContext } from '../../types';
import { Header } from './Header';
import { Sidebar } from './Sidebar';

interface AppLayoutProps {
  role: Role;
  userName: string;
  view: View;
  onNavigate: (view: View) => void;
  breadcrumbs: string[];
  zona: ZonaContext;
  onZona: (zona: ZonaContext) => void;
  children: ReactNode;
}

const NARROW = '(max-width: 1023px)';

export function AppLayout({ role, userName, view, onNavigate, breadcrumbs, zona, onZona, children }: AppLayoutProps) {
  const [collapsed, setCollapsed] = useState(() => window.matchMedia(NARROW).matches);

  useEffect(() => {
    const mq = window.matchMedia(NARROW);
    const onChange = (e: MediaQueryListEvent) => setCollapsed(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return (
    <div className="flex h-full bg-canvas">
      <Sidebar collapsed={collapsed} role={role} userName={userName} view={view} onNavigate={onNavigate} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          collapsed={collapsed}
          onToggleSidebar={() => setCollapsed((c) => !c)}
          breadcrumbs={breadcrumbs}
          zona={zona}
          onZona={onZona}
        />
        <main className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[1400px] p-4 sm:p-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
