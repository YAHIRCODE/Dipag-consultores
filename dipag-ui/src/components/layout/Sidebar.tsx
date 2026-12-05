import { NAV_ITEMS, type NavItem } from '../../config/nav';
import { cn } from '../../lib/cn';
import { ROLE_LABEL, type Role, type View } from '../../types';

interface SidebarProps {
  collapsed: boolean;
  role: Role;
  userName: string;
  view: View;
  onNavigate: (view: View) => void;
}

const GROUPS: NavItem['group'][] = ['Operación', 'Administración'];

function initials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
}

export function Sidebar({ collapsed, role, userName, view, onNavigate }: SidebarProps) {
  return (
    <aside
      className={cn(
        'flex shrink-0 flex-col border-r border-slate-200 bg-white transition-[width] duration-150 ease-out',
        collapsed ? 'w-16' : 'w-60',
      )}
      aria-label="Navegación principal"
    >
      <div className={cn('flex h-14 shrink-0 items-center gap-2.5 border-b border-slate-200', collapsed ? 'justify-center' : 'px-4')}>
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-slate-900 text-sm font-semibold text-white">
          D
        </div>
        {!collapsed && (
          <div className="min-w-0 leading-tight">
            <div className="truncate text-sm font-semibold text-slate-900">DIPAG</div>
            <div className="truncate text-xs text-slate-500">Seguimiento operativo</div>
          </div>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto p-2">
        {GROUPS.map((group) => {
          const items = NAV_ITEMS.filter((i) => i.group === group && i.roles.includes(role));
          if (items.length === 0) return null;
          return (
            <div key={group} className="mb-2">
              {collapsed ? (
                <div className="mx-2 my-2 border-t border-slate-100 first:hidden" />
              ) : (
                <div className="px-2.5 pb-1.5 pt-2 text-xs uppercase tracking-wider text-slate-400">{group}</div>
              )}
              <ul className="space-y-0.5">
                {items.map((item) => {
                  const active = item.view === view;
                  const label = item.label[role];
                  return (
                    <li key={item.view}>
                      <button
                        type="button"
                        onClick={() => onNavigate(item.view)}
                        title={collapsed ? label : undefined}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                          'flex h-9 w-full items-center gap-2.5 rounded-md text-sm transition-colors duration-150 ease-out',
                          collapsed ? 'justify-center' : 'px-2.5',
                          active
                            ? 'bg-slate-100 font-semibold text-slate-900'
                            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
                        )}
                      >
                        <item.icon className={cn('h-4 w-4 shrink-0', active ? 'text-blue-800' : 'text-slate-400')} aria-hidden="true" />
                        {!collapsed && <span className="truncate">{label}</span>}
                        {collapsed && <span className="sr-only">{label}</span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-slate-200 p-2">
        <div className={cn('flex items-center gap-2.5 rounded-md py-1.5', collapsed ? 'justify-center' : 'px-2')}>
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-slate-100 text-xs font-semibold text-slate-700"
            title={collapsed ? `${userName} · ${ROLE_LABEL[role]}` : undefined}
          >
            {initials(userName)}
          </div>
          {!collapsed && (
            <div className="min-w-0 leading-tight">
              <div className="truncate text-sm font-semibold text-slate-900">{userName}</div>
              <div className="truncate text-xs text-slate-500">{ROLE_LABEL[role]}</div>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
