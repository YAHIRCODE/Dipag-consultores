import { useState, type FormEvent } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Chip } from '../../components/ui/Chip';
import { FormField, INPUT_BASE } from '../../components/ui/FormField';
import { Modal } from '../../components/ui/Modal';
import { get, send } from '../api';
import { Aviso, Persona, Tabla, Tarjeta, Titulo, useDatos, type Avisar } from '../ui';
import { ROLES, type Empresa, type Rol, type Usuario } from '../types';

interface Catalogo { permisos: string[]; porRol: Record<Rol, string[]> }
const NOMBRES: Record<string, string> = { dashboard: 'Panel', folios: 'Folios', captura: 'Captura', reportes: 'Reporte general', reportes_avanzados: 'Reportes por niveles' };
// El menú ignora estos permisos para el rol (App.tsx): no se ofrecen
const NO_APLICA: Record<Rol, { permisos: string[]; motivo: string }> = {
  tecnico: { permisos: ['dashboard', 'reportes', 'reportes_avanzados'], motivo: 'El Panel general y los reportes no están disponibles para técnicos (ellos tienen Mi trabajo).' },
  supervisor: { permisos: ['captura'], motivo: 'Captura es solo para técnicos.' },
  admin: { permisos: [], motivo: '' },
};

function Formulario({ usuario, catalogo, empresas, onClose, onGuardado, soloLectura }: {
  soloLectura?: boolean;
  usuario: Usuario | null;
  catalogo: Catalogo;
  empresas: Empresa[];
  onClose: () => void;
  onGuardado: (nombre: string) => void;
}) {
  const [d, setD] = useState({
    nombre: usuario?.nombre ?? '',
    rol: usuario?.rol ?? ('tecnico' as Rol),
    username: usuario?.username ?? '',
    expediente: usuario?.expediente ?? '',
    telefono: usuario?.telefono ?? '',
    password: '',
    id_empresa: String(usuario?.empresa?.id_empresa ?? ''),
    activo: usuario?.activo ?? true,
  });
  const [permisos, setPermisos] = useState(usuario?.permisos ?? catalogo.porRol[usuario?.rol ?? 'tecnico']);
  const [error, setError] = useState<string | null>(null);
  const [tocados, setTocados] = useState(false);
  const esAdmin = d.rol === 'admin';

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    const cuerpo = {
      nombre: d.nombre,
      rol: d.rol,
      activo: d.activo,
      ...(tocados && { permisos: permisos.filter((p) => !NO_APLICA[d.rol].permisos.includes(p)) }),
      ...(esAdmin ? { username: d.username } : { expediente: d.expediente }),
      // Al editar, null borra el dato; al crear, se omite
      ...((d.telefono || usuario) && { telefono: d.telefono || null }),
      ...(d.password && { password: d.password }),
      ...((d.id_empresa || usuario) && { id_empresa: d.id_empresa ? Number(d.id_empresa) : null }),
    };
    try {
      if (usuario) await send('PUT', `/usuario/${usuario.id_usuario}`, cuerpo);
      else await send('POST', '/usuario', cuerpo);
      onGuardado(d.nombre);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const campo = (k: 'nombre' | 'username' | 'expediente' | 'telefono' | 'password', etiqueta: string, extra: object = {}) => (
    <FormField id={`u-${k}`} label={etiqueta}>
      <input id={`u-${k}`} className={INPUT_BASE} value={d[k]} onChange={(e) => setD({ ...d, [k]: e.target.value })} {...extra} />
    </FormField>
  );

  return (
    <Modal title={usuario ? 'Editar usuario' : 'Nuevo usuario'} onClose={onClose}>
      <form onSubmit={(e) => void guardar(e)} className="space-y-3">
        {campo('nombre', 'Nombre', { required: true })}
        <FormField id="u-rol" label="Rol">
          <select id="u-rol" className={INPUT_BASE} value={d.rol} onChange={(e) => { const rol = e.target.value as Rol; setD({ ...d, rol }); setPermisos(catalogo.porRol[rol]); setTocados(Boolean(usuario)); }}>
            {Object.entries(ROLES).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </FormField>
        {esAdmin ? campo('username', 'Usuario', { required: true, minLength: 3 }) : campo('expediente', 'Expediente', { required: true })}
        {campo('password', esAdmin && !usuario ? 'Contraseña' : usuario ? 'Nueva contraseña (opcional)' : 'Contraseña (opcional: entra por IP)', { type: 'password', minLength: 8, required: esAdmin && !usuario, autoComplete: 'new-password' })}
        {campo('telefono', 'Teléfono')}
        <FormField id="u-emp" label="Empresa">
          <select id="u-emp" className={INPUT_BASE} value={d.id_empresa} onChange={(e) => setD({ ...d, id_empresa: e.target.value })}>
            <option value="">Sin empresa</option>
            {empresas.map((x) => <option key={x.id_empresa} value={x.id_empresa}>{x.nombre}</option>)}
          </select>
        </FormField>
        <div>
          <p className="mb-1 text-xs font-semibold">Permisos de acceso</p>
          {d.rol === 'admin' ? (
            <p className="text-xs text-slate-600">El administrador tiene todos.</p>
          ) : (
            <>
              <div className="flex flex-wrap gap-1.5">
                {catalogo.permisos.map((p) => {
                  const fuera = NO_APLICA[d.rol].permisos.includes(p);
                  return (
                    <Chip key={p} label={NOMBRES[p] ?? p} selected={permisos.includes(p)} disabled={fuera} title={fuera ? NO_APLICA[d.rol].motivo : undefined} onClick={() => { setTocados(true); setPermisos((l) => (l.includes(p) ? l.filter((x) => x !== p) : [...l, p])); }} />
                  );
                })}
              </div>
              {NO_APLICA[d.rol].motivo && <p className="mt-1.5 text-xs text-slate-600">{NO_APLICA[d.rol].motivo}</p>}
            </>
          )}
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="h-4 w-4 accent-blue-700" checked={d.activo} onChange={(e) => setD({ ...d, activo: e.target.checked })} /> Acceso habilitado
        </label>
        <Aviso error={error} />
        {soloLectura && <p className="text-xs text-slate-600">{AVISO_DEMO}</p>}
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
          <Button onClick={onClose}>{soloLectura ? 'Cerrar' : 'Cancelar'}</Button>
          <Button variant="primary" type="submit" disabled={soloLectura}>Guardar</Button>
        </div>
      </form>
    </Modal>
  );
}

/** En la demo pública se ve todo, pero las cuentas no se pueden cambiar. */
const AVISO_DEMO = 'En la demo pública los usuarios son de solo lectura: puedes ver los permisos, pero no guardar cambios.';

export function Usuarios({ onAviso, soloLectura }: { onAviso: Avisar; soloLectura?: boolean }) {
  const { datos, error, recargar } = useDatos(async () => {
    const [usuarios, catalogo, empresas] = await Promise.all([get<Usuario[]>('/usuario'), get<Catalogo>('/permisos'), get<Empresa[]>('/empresa/listar')]);
    return { usuarios, catalogo, empresas };
  });
  const [editando, setEditando] = useState<Usuario | 'nuevo' | null>(null);

  const liberar = async (u: Usuario) => {
    try {
      await send('PUT', `/usuario/${u.id_usuario}`, { ip: null });
      onAviso(`Equipo de ${u.nombre} liberado.`);
      recargar();
    } catch (e) {
      onAviso((e as Error).message, 'error');
    }
  };

  const desbloquear = async (u: Usuario) => {
    try {
      await send('PUT', `/usuario/${u.id_usuario}`, { bloqueado: false });
      onAviso(`${u.nombre} desbloqueado.`);
      recargar();
    } catch (e) {
      onAviso((e as Error).message, 'error');
    }
  };

  return (
    <>
      <Titulo texto="Usuarios y permisos" sub="Quién entra, desde qué equipo y qué puede ver">
        <Button size="sm" variant="primary" disabled={!datos} onClick={() => setEditando('nuevo')}>Nuevo usuario</Button>
      </Titulo>
      <Aviso error={error} onReintentar={recargar} />
      <Tarjeta>
        <Tabla
          columnas={['Nombre', 'Rol', 'Usuario / expediente', 'Equipo (IP)', 'Acceso', '']}
          filas={datos?.usuarios.map((u) => [
            <Persona nombre={u.nombre} />,
            ROLES[u.rol],
            u.rol === 'admin' ? u.username : u.expediente,
            u.ip ?? '—',
            <Badge tone={u.bloqueado ? 'rose' : u.activo ? 'emerald' : 'neutral'}>{u.bloqueado ? 'Bloqueado' : u.activo ? 'Activo' : 'Suspendido'}</Badge>,
            <div className="flex gap-1.5">
              <Button size="sm" onClick={() => setEditando(u)}>Editar</Button>
              {u.ip && <Button size="sm" disabled={soloLectura} title={soloLectura ? AVISO_DEMO : undefined} onClick={() => void liberar(u)}>Liberar equipo</Button>}
              {u.bloqueado && <Button size="sm" disabled={soloLectura} title={soloLectura ? AVISO_DEMO : undefined} onClick={() => void desbloquear(u)}>Desbloquear</Button>}
            </div>,
          ]) ?? null}
        />
      </Tarjeta>
      {editando && datos && (
        <Formulario
          usuario={editando === 'nuevo' ? null : editando}
          catalogo={datos.catalogo}
          empresas={datos.empresas}
          soloLectura={soloLectura}
          onClose={() => setEditando(null)}
          onGuardado={(n) => { setEditando(null); onAviso(`Usuario ${n} guardado.`); recargar(); }}
        />
      )}
    </>
  );
}
