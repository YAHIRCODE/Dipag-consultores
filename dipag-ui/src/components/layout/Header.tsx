import { Check, ChevronDown, ChevronRight, Globe2, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useSession } from '../../context/SessionContext';
import { cn } from '../../lib/cn';
import { ROLE_LABEL, ZONAS, type Role, type ZonaContext } from '../../types';
import { Dropdown, MenuItem } from '../ui/Dropdown';

interface HeaderProps {
  collapsed: boolean;
  onToggleSidebar: () => void;
  breadcrumbs: string[];
  zona: ZonaContext;
  onZona: (zona: ZonaContext) => void;
}

const ROLES: Role[] = ['admin', 'supervisor', 'tecnico'];

export function zonaLabel(z: ZonaContext): string {
  return z === 'todas' ? 'Todas las zonas' : z;
}

export function Header({ collapsed, onToggleSidebar, breadcrumbs, zona, onZona }: HeaderProps) {
  const { user, setRole } = useSession();
  const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose;

  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-3 border-b border-slate-200 bg-white px-4">
      <button
        type="button"
        onClick={onToggleSidebar}
        aria-label={collapsed ? 'Expandir menú lateral' : 'Colapsar menú lateral'}
        aria-expanded={!collapsed}
        className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-colors duration-150 ease-out hover:bg-slate-100 hover:text-slate-900"
      >
        <ToggleIcon className="h-4 w-4" />
      </button>

      <nav aria-label="Ruta de navegación" className="min-w-0">
        <ol className="flex items-center gap-1.5 text-sm">
          {breadcrumbs.map((crumb, i) => {
            const last = i === breadcrumbs.length - 1;
            return (
              <li key={`${crumb}-${i}`} className={cn('flex items-center gap-1.5', i > 0 && i < breadcrumbs.length - 1 && 'hidden sm:flex')}>
                {i > 0 && <ChevronRight className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />}
                <span className={cn('truncate', last ? 'font-semibold text-slate-900' : 'text-slate-500')} aria-current={last ? 'page' : undefined}>
                  {crumb}
                </span>
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="ml-auto flex items-center gap-2">
        <Dropdown
          renderTrigger={({ open, toggle }) => (
            <button
              type="button"
              onClick={toggle}
              aria-haspopup="menu"
              aria-expanded={open}
              className="flex h-8 items-center gap-2 rounded-md border border-slate-200 bg-white px-2.5 text-sm text-slate-700 transition-colors duration-150 ease-out hover:bg-slate-50"
            >
              <Globe2 className="h-4 w-4 text-slate-400" aria-hidden="true" />
              <span className="hidden sm:inline">{zonaLabel(zona)}</span>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            </button>
          )}
        >
          {(close) => (
            <>
              <div className="px-2.5 pb-1 pt-1.5 text-xs uppercase tracking-wider text-slate-400">Contexto de zona</div>
              {(['todas', ...ZONAS] as ZonaContext[]).map((z) => (
                <MenuItem
                  key={z}
                  active={z === zona}
                  onClick={() => {
                    onZona(z);
                    close();
                  }}
                >
                  <span className="flex-1">{zonaLabel(z)}</span>
                  {z === zona && <Check className="h-4 w-4 text-blue-800" aria-hidden="true" />}
                </MenuItem>
              ))}
            </>
          )}
        </Dropdown>

        <Dropdown
          renderTrigger={({ open, toggle }) => (
            <button
              type="button"
              onClick={toggle}
              aria-haspopup="menu"
              aria-expanded={open}
              aria-label="Perfil"
              className="flex h-8 items-center gap-2 rounded-md border border-slate-200 bg-white pl-1 pr-2 text-sm text-slate-700 transition-colors duration-150 ease-out hover:bg-slate-50"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-900 text-[11px] font-semibold text-white">
                {user.nombre
                  .split(' ')
                  .slice(0, 2)
                  .map((p) => p[0])
                  .join('')}
              </span>
              <span className="hidden sm:inline">{ROLE_LABEL[user.role]}</span>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            </button>
          )}
          className="w-60"
        >
          {(close) => (
            <>
              <div className="border-b border-slate-100 px-2.5 pb-2 pt-1.5">
                <div className="text-sm font-semibold text-slate-900">{user.nombre}</div>
                <div className="text-xs text-slate-500">{ROLE_LABEL[user.role]}</div>
              </div>
              <div className="px-2.5 pb-1 pt-2 text-xs uppercase tracking-wider text-slate-400">Ver como (desarrollo)</div>
              {ROLES.map((r) => (
                <MenuItem
                  key={r}
                  active={r === user.role}
                  onClick={() => {
                    setRole(r);
                    close();
                  }}
                >
                  <span className="flex-1">{ROLE_LABEL[r]}</span>
                  {r === user.role && <Check className="h-4 w-4 text-blue-800" aria-hidden="true" />}
                </MenuItem>
              ))}
            </>
          )}
        </Dropdown>
      </div>
    </header>
  );
}
