import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Role, User } from '../types';

/**
 * Sesión del usuario. En producción `user` debe venir de la autenticación existente;
 * `setRole` solo se expone para poder revisar la UI de cada rol durante el desarrollo.
 */
const USERS: Record<Role, User> = {
  admin: { id: 'u-1', nombre: 'Andrea Salas', role: 'admin' },
  supervisor: { id: 'u-2', nombre: 'Ricardo Núñez', role: 'supervisor' },
  tecnico: { id: 'u-3', nombre: 'Mauricio Torres', role: 'tecnico' },
};

interface SessionValue {
  user: User;
  setRole: (role: Role) => void;
}

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ initialRole = 'supervisor', children }: { initialRole?: Role; children: ReactNode }) {
  const [role, setRole] = useState<Role>(initialRole);
  const value = useMemo<SessionValue>(() => ({ user: USERS[role], setRole }), [role]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession debe usarse dentro de <SessionProvider>');
  return ctx;
}
