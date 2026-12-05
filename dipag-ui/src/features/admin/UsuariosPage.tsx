import { KeyRound, Pencil, Plus, Power, Search } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { usuariosApi } from '../../api/catalogos';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Chip } from '../../components/ui/Chip';
import { FormField, INPUT_BASE } from '../../components/ui/FormField';
import { Modal } from '../../components/ui/Modal';
import { Skeleton } from '../../components/ui/Skeleton';
import { useCatalogo } from '../../hooks/useCatalogo';
import { ROLE_LABEL, ZONAS, type Role, type Usuario, type UsuarioInput, type Zona } from '../../types';

interface UsuariosPageProps {
  onNotify: (message: string) => void;
}

type FiltroUsr = 'todos' | Role;
const ROLES_LISTA: Role[] = ['admin', 'supervisor', 'tecnico'];
const CORREO_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const normUsr = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const TH_USR = 'h-9 whitespace-nowrap px-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-500';
const ROL_TONE = { admin: 'blue', supervisor: 'amber', tecnico: 'neutral' } as const;

const VACIO: UsuarioInput = { nombre: '', expediente: '', correo: '', rol: 'tecnico', zona: ZONAS[0], activo: true, password: '' };

function generarPassword(): string {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const bytes = new Uint32Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => abc[b % abc.length]).join('');
}

export function UsuariosPage({ onNotify }: UsuariosPageProps) {
  const { items, loading, error, reload, create, update } = useCatalogo(usuariosApi);
  const [query, setQuery] = useState('');
  const [filtro, setFiltro] = useState<FiltroUsr>('todos');
  const [editando, setEditando] = useState<Usuario | 'nuevo' | null>(null);

  const visibles = useMemo(() => {
    const q = normUsr(query.trim());
    return items.filter((u) => (filtro === 'todos' || u.rol === filtro) && (!q || normUsr(`${u.nombre} ${u.expediente} ${u.correo}`).includes(q)));
  }, [items, query, filtro]);

  const alternar = async (u: Usuario) => {
    try {
      await update(u.id, { activo: !u.activo });
      onNotify(`Acceso de ${u.nombre} ${u.activo ? 'desactivado' : 'activado'}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'No se pudo actualizar el usuario.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold leading-tight text-slate-900">Usuarios y técnicos</h1>
          <p className="text-sm text-slate-500">Altas, roles y credenciales de acceso · <span className="font-mono text-xs">/usuario</span></p>
        </div>
        <Button variant="primary" size="sm" onClick={() => setEditando('nuevo')}>
          <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Nuevo usuario
        </Button>
      </div>

      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <span className="flex-1">{error}</span>
          <Button size="sm" onClick={reload}>Reintentar</Button>
        </div>
      )}

      <section className="rounded-lg border border-slate-200 bg-white" aria-label="Listado de usuarios">
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 p-3">
          <div className="relative w-full sm:w-72">
            <label htmlFor="buscar-usuarios" className="sr-only">Buscar usuarios</label>
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              id="buscar-usuarios"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar nombre, expediente, correo…"
              className="h-8 w-full rounded-md border border-slate-200 bg-white pl-8 pr-2.5 text-sm placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-800"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtrar por rol">
            <Chip label="Todos" count={items.length} selected={filtro === 'todos'} onClick={() => setFiltro('todos')} />
            {ROLES_LISTA.map((r) => (
              <Chip key={r} label={ROLE_LABEL[r]} count={items.filter((u) => u.rol === r).length} selected={filtro === r} onClick={() => setFiltro(r)} />
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/60">
              <tr>
                <th scope="col" className={TH_USR}>Usuario</th>
                <th scope="col" className={TH_USR}>Expediente</th>
                <th scope="col" className={TH_USR}>Rol</th>
                <th scope="col" className={TH_USR}>Zona</th>
                <th scope="col" className={TH_USR}>Acceso</th>
                <th scope="col" className={`${TH_USR} text-right`}>Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading &&
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 6 }).map((__, j) => (
                      <td key={j} className="px-4 py-3"><Skeleton className="h-4 w-24" /></td>
                    ))}
                  </tr>
                ))}
              {!loading &&
                visibles.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5">
                      <div className="font-semibold text-slate-900">{u.nombre}</div>
                      <div className="text-xs text-slate-500">{u.correo}</div>
                    </td>
                    <td className="px-4 py-2.5 font-mono tabular-nums text-slate-600">{u.expediente}</td>
                    <td className="px-4 py-2.5"><Badge tone={ROL_TONE[u.rol]}>{ROLE_LABEL[u.rol]}</Badge></td>
                    <td className="px-4 py-2.5 text-slate-700">{u.zona}</td>
                    <td className="px-4 py-2.5"><Badge tone={u.activo ? 'emerald' : 'neutral'} dot>{u.activo ? 'Activo' : 'Suspendido'}</Badge></td>
                    <td className="px-4 py-2.5">
                      <div className="flex justify-end gap-1.5">
                        <Button size="sm" onClick={() => setEditando(u)} aria-label={`Editar ${u.nombre}`}>
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Editar
                        </Button>
                        <Button size="sm" onClick={() => void alternar(u)} aria-label={`${u.activo ? 'Suspender' : 'Activar'} a ${u.nombre}`}>
                          <Power className="h-3.5 w-3.5" aria-hidden="true" /> {u.activo ? 'Suspender' : 'Activar'}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
          {!loading && visibles.length === 0 && (
            <p className="px-4 py-12 text-center text-sm text-slate-500">No hay usuarios con este filtro.</p>
          )}
        </div>
      </section>

      {editando && (
        <UsuarioForm
          usuario={editando === 'nuevo' ? null : editando}
          existentes={items}
          onClose={() => setEditando(null)}
          onSave={async (datos) => {
            if (editando === 'nuevo') {
              await create(datos);
              onNotify(`Usuario ${datos.nombre} creado con credenciales de acceso.`);
            } else {
              await update(editando.id, datos);
              onNotify(`Usuario ${datos.nombre} actualizado${datos.password ? ' y contraseña restablecida' : ''}.`);
            }
            setEditando(null);
          }}
        />
      )}
    </div>
  );
}

type ErroresUsr = Partial<Record<keyof UsuarioInput, string>>;

function UsuarioForm({
  usuario,
  existentes,
  onClose,
  onSave,
}: {
  usuario: Usuario | null;
  existentes: Usuario[];
  onClose: () => void;
  onSave: (datos: UsuarioInput) => Promise<void>;
}) {
  const [datos, setDatos] = useState<UsuarioInput>(
    usuario
      ? { nombre: usuario.nombre, expediente: usuario.expediente, correo: usuario.correo, rol: usuario.rol, zona: usuario.zona, activo: usuario.activo, password: '' }
      : VACIO,
  );
  const [errores, setErrores] = useState<ErroresUsr>({});
  const [saving, setSaving] = useState(false);
  const [fallo, setFallo] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);

  const set = <K extends keyof UsuarioInput>(k: K, v: UsuarioInput[K]) => setDatos((d) => ({ ...d, [k]: v }));

  const validar = (): boolean => {
    const e: ErroresUsr = {};
    if (!datos.nombre.trim()) e.nombre = 'El nombre es obligatorio.';
    const exp = datos.expediente.trim();
    if (!exp) e.expediente = 'El expediente es obligatorio.';
    else if (existentes.some((x) => x.id !== usuario?.id && x.expediente === exp)) e.expediente = 'Ese expediente ya está asignado.';
    const correo = datos.correo.trim();
    if (!CORREO_RE.test(correo)) e.correo = 'Correo no válido.';
    else if (existentes.some((x) => x.id !== usuario?.id && x.correo.toLowerCase() === correo.toLowerCase())) e.correo = 'Ese correo ya está registrado.';
    const pw = datos.password ?? '';
    if (!usuario && pw.length < 8) e.password = 'La contraseña debe tener al menos 8 caracteres.';
    if (usuario && pw && pw.length < 8) e.password = 'Mínimo 8 caracteres (o déjala vacía para conservar la actual).';
    setErrores(e);
    return Object.keys(e).length === 0;
  };

  const enviar = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!validar()) return;
    setSaving(true);
    setFallo(null);
    try {
      const { password, ...resto } = datos;
      await onSave({
        ...resto,
        nombre: datos.nombre.trim(),
        expediente: datos.expediente.trim(),
        correo: datos.correo.trim().toLowerCase(),
        ...(password ? { password } : {}),
      });
    } catch (e) {
      setFallo(e instanceof Error ? e.message : 'No se pudo guardar.');
      setSaving(false);
    }
  };

  return (
    <Modal
      title={usuario ? 'Editar usuario' : 'Nuevo usuario'}
      description="Define el rol, la zona y las credenciales de acceso."
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose} disabled={saving}>Cancelar</Button>
          <Button variant="primary" type="submit" form="form-usuario" disabled={saving}>
            {saving ? 'Guardando…' : 'Guardar'}
          </Button>
        </>
      }
    >
      <form id="form-usuario" onSubmit={(e) => void enviar(e)} noValidate className="space-y-3">
        <FormField id="usr-nombre" label="Nombre completo *" error={errores.nombre}>
          <input id="usr-nombre" className={INPUT_BASE} value={datos.nombre} onChange={(e) => set('nombre', e.target.value)} autoFocus aria-invalid={!!errores.nombre} />
        </FormField>
        <div className="grid grid-cols-2 gap-3">
          <FormField id="usr-exp" label="Expediente *" error={errores.expediente}>
            <input id="usr-exp" className={`${INPUT_BASE} font-mono`} value={datos.expediente} onChange={(e) => set('expediente', e.target.value)} aria-invalid={!!errores.expediente} />
          </FormField>
          <FormField id="usr-correo" label="Correo *" error={errores.correo}>
            <input id="usr-correo" type="email" className={INPUT_BASE} value={datos.correo} onChange={(e) => set('correo', e.target.value)} aria-invalid={!!errores.correo} />
          </FormField>
          <FormField id="usr-rol" label="Rol">
            <select id="usr-rol" className={INPUT_BASE} value={datos.rol} onChange={(e) => set('rol', e.target.value as Role)}>
              {ROLES_LISTA.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
            </select>
          </FormField>
          <FormField id="usr-zona" label="Zona">
            <select id="usr-zona" className={INPUT_BASE} value={datos.zona} onChange={(e) => set('zona', e.target.value as Zona)}>
              {ZONAS.map((z) => <option key={z} value={z}>{z}</option>)}
            </select>
          </FormField>
        </div>
        <FormField
          id="usr-pw"
          label={usuario ? 'Restablecer contraseña' : 'Contraseña *'}
          error={errores.password}
          hint={usuario ? 'Déjala vacía para conservar la actual.' : 'Mínimo 8 caracteres. Compártela con el usuario por un canal seguro.'}
        >
          <div className="flex gap-2">
            <input
              id="usr-pw"
              type={visible ? 'text' : 'password'}
              autoComplete="new-password"
              className={`${INPUT_BASE} font-mono`}
              value={datos.password ?? ''}
              onChange={(e) => set('password', e.target.value)}
              aria-invalid={!!errores.password}
            />
            <Button
              onClick={() => {
                set('password', generarPassword());
                setVisible(true);
              }}
            >
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" /> Generar
            </Button>
          </div>
        </FormField>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={datos.activo} onChange={(e) => set('activo', e.target.checked)} className="h-4 w-4 rounded border-slate-300" />
          Acceso habilitado
        </label>
        {fallo && <p role="alert" className="text-xs text-rose-700">{fallo}</p>}
      </form>
    </Modal>
  );
}
