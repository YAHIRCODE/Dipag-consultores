import { Activity, Building2, ClipboardPaste, LayoutDashboard, Network, UserCog, type LucideIcon } from 'lucide-react';
import type { Role, View } from '../types';

export interface NavItem {
  view: View;
  label: Record<Role, string>;
  icon: LucideIcon;
  roles: Role[];
  group: 'Operación' | 'Administración';
}

/** Navegación por rol. Añadir un módulo = añadir un elemento aquí y su vista en App.tsx. */
export const NAV_ITEMS: NavItem[] = [
  {
    view: 'operativo',
    label: { admin: 'Dashboard', supervisor: 'Dashboard', tecnico: 'Dashboard' },
    icon: Activity,
    roles: ['admin', 'supervisor'],
    group: 'Operación',
  },
  {
    view: 'folios',
    label: { admin: 'Folios', supervisor: 'Folios', tecnico: 'Mis folios' },
    icon: LayoutDashboard,
    roles: ['admin', 'supervisor', 'tecnico'],
    group: 'Operación',
  },
  {
    view: 'ingesta',
    label: { admin: 'Captura de folios', supervisor: 'Captura de folios', tecnico: 'Captura de folios' },
    icon: ClipboardPaste,
    roles: ['admin', 'supervisor', 'tecnico'],
    group: 'Operación',
  },
  {
    view: 'reportes',
    label: { admin: 'Reportes', supervisor: 'Reportes', tecnico: 'Reportes' },
    icon: Network,
    roles: ['admin', 'supervisor'],
    group: 'Operación',
  },
  {
    view: 'empresas',
    label: { admin: 'Empresas', supervisor: 'Empresas', tecnico: 'Empresas' },
    icon: Building2,
    roles: ['admin'],
    group: 'Administración',
  },
  {
    view: 'usuarios',
    label: { admin: 'Usuarios y técnicos', supervisor: 'Usuarios y técnicos', tecnico: 'Usuarios y técnicos' },
    icon: UserCog,
    roles: ['admin'],
    group: 'Administración',
  },
];
