import { useState, type FormEvent } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { FormField, INPUT_BASE } from '../../components/ui/FormField';
import { Modal } from '../../components/ui/Modal';
import { get, send } from '../api';
import { Aviso, Tabla, Tarjeta, Titulo, useDatos, type Avisar } from '../ui';
import type { Empresa } from '../types';

const CAMPOS = [
  ['nombre', 'Nombre', true],
  ['expediente', 'Expediente', true],
  ['contacto_principal', 'Contacto', false],
  ['telefono', 'Teléfono', false],
  ['email', 'Correo', false],
  ['direccion', 'Dirección', false],
] as const;

const AVISO_DEMO = 'En la demo pública las empresas son de solo lectura.';

function Formulario({ empresa, onClose, onGuardado, soloLectura }: { empresa: Empresa | null; onClose: () => void; onGuardado: () => void; soloLectura?: boolean }) {
  const [d, setD] = useState<Record<string, string>>(() => Object.fromEntries(CAMPOS.map(([k]) => [k, empresa?.[k] ?? ''])));
  const [activo, setActivo] = useState(empresa?.activo ?? true);
  const [error, setError] = useState<string | null>(null);

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    // Vacío: al editar se manda null para borrar el dato; al crear se omite
    const campos = Object.entries(d).filter(([, v]) => empresa || v.trim());
    const cuerpo = { ...Object.fromEntries(campos.map(([k, v]) => [k, v.trim() || null])), activo };
    try {
      if (empresa) await send('PUT', `/empresa/actualizar/${empresa.id_empresa}`, cuerpo);
      else await send('POST', '/empresa/create-empresa', cuerpo);
      onGuardado();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <Modal title={empresa ? 'Editar empresa' : 'Nueva empresa'} onClose={onClose}>
      <form onSubmit={(e) => void guardar(e)} className="space-y-3">
        {CAMPOS.map(([k, etiqueta, requerido]) => (
          <FormField key={k} id={`e-${k}`} label={etiqueta}>
            <input id={`e-${k}`} type={k === 'email' ? 'email' : 'text'} required={requerido} className={INPUT_BASE} value={d[k]} onChange={(e) => setD({ ...d, [k]: e.target.value })} />
          </FormField>
        ))}
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="h-4 w-4 accent-blue-700" checked={activo} onChange={(e) => setActivo(e.target.checked)} /> Activa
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

export function Empresas({ onAviso, soloLectura }: { onAviso: Avisar; soloLectura?: boolean }) {
  const { datos, error, recargar } = useDatos(() => get<Empresa[]>('/empresa/listar'));
  const [editando, setEditando] = useState<Empresa | 'nueva' | null>(null);
  return (
    <>
      <Titulo texto="Empresas" sub="Compañías a las que pertenecen los folios">
        <Button size="sm" variant="primary" onClick={() => setEditando('nueva')}>Nueva empresa</Button>
      </Titulo>
      <Aviso error={error} onReintentar={recargar} />
      <Tarjeta>
        <Tabla
          columnas={['Empresa', 'Expediente', 'Contacto', 'Estatus', '']}
          vacio="Aún no hay empresas."
          filas={datos?.map((x) => [
            x.nombre,
            x.expediente,
            x.contacto_principal ?? '—',
            <Badge tone={x.activo ? 'emerald' : 'neutral'}>{x.activo ? 'Activa' : 'Inactiva'}</Badge>,
            <Button size="sm" onClick={() => setEditando(x)}>Editar</Button>,
          ]) ?? null}
        />
      </Tarjeta>
      {editando && (
        <Formulario
          empresa={editando === 'nueva' ? null : editando}
          soloLectura={soloLectura}
          onClose={() => setEditando(null)}
          onGuardado={() => { setEditando(null); onAviso('Empresa guardada.'); recargar(); }}
        />
      )}
    </>
  );
}
