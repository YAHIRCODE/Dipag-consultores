import { Pencil, Plus, Power, Search } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { empresasApi } from '../../api/catalogos';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Chip } from '../../components/ui/Chip';
import { FormField, INPUT_BASE } from '../../components/ui/FormField';
import { Modal } from '../../components/ui/Modal';
import { Skeleton } from '../../components/ui/Skeleton';
import { useCatalogo } from '../../hooks/useCatalogo';
import type { Empresa, EmpresaInput, Folio } from '../../types';

interface EmpresasPageProps {
  folios: Folio[];
  onNotify: (message: string) => void;
}

type FiltroEmp = 'todas' | 'activas' | 'inactivas';
const EMPRESA_VACIA: EmpresaInput = { nombre: '', rfc: '', contacto: '', telefono: '', activa: true };
const RFC_RE = /^[A-ZÑ&]{3,4}\d{6}[A-Z\d]{3}$/;

const normEmp = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const TH_EMP = 'h-9 whitespace-nowrap px-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-500';

export function EmpresasPage({ folios, onNotify }: EmpresasPageProps) {
  const { items, loading, error, reload, create, update } = useCatalogo(empresasApi);
  const [query, setQuery] = useState('');
  const [filtro, setFiltro] = useState<FiltroEmp>('todas');
  const [editando, setEditando] = useState<Empresa | 'nueva' | null>(null);

  const conteo = useMemo(() => {
    const m = new Map<string, number>();
    for (const f of folios) m.set(f.empresa, (m.get(f.empresa) ?? 0) + 1);
    return m;
  }, [folios]);

  const visibles = useMemo(() => {
    const q = normEmp(query.trim());
    return items.filter((e) => {
      if (filtro === 'activas' && !e.activa) return false;
      if (filtro === 'inactivas' && e.activa) return false;
      return !q || normEmp(`${e.nombre} ${e.rfc} ${e.contacto}`).includes(q);
    });
  }, [items, query, filtro]);

  const alternar = async (e: Empresa) => {
    try {
      await update(e.id, { activa: !e.activa });
      onNotify(`Empresa ${e.nombre} ${e.activa ? 'desactivada' : 'activada'}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'No se pudo actualizar la empresa.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold leading-tight text-slate-900">Empresas</h1>
          <p className="text-sm text-slate-500">Catálogo de empresas asociadas · <span className="font-mono text-xs">/empresa</span></p>
        </div>
        <Button variant="primary" size="sm" onClick={() => setEditando('nueva')}>
          <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Nueva empresa
        </Button>
      </div>

      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <span className="flex-1">{error}</span>
          <Button size="sm" onClick={reload}>Reintentar</Button>
        </div>
      )}

      <section className="rounded-lg border border-slate-200 bg-white" aria-label="Listado de empresas">
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 p-3">
          <div className="relative w-full sm:w-72">
            <label htmlFor="buscar-empresas" className="sr-only">Buscar empresas</label>
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              id="buscar-empresas"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar nombre, RFC, contacto…"
              className="h-8 w-full rounded-md border border-slate-200 bg-white pl-8 pr-2.5 text-sm placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-800"
            />
          </div>
          <div className="flex items-center gap-1.5" role="group" aria-label="Filtrar por estatus">
            <Chip label="Todas" selected={filtro === 'todas'} onClick={() => setFiltro('todas')} />
            <Chip label="Activas" selected={filtro === 'activas'} onClick={() => setFiltro('activas')} />
            <Chip label="Inactivas" selected={filtro === 'inactivas'} onClick={() => setFiltro('inactivas')} />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/60">
              <tr>
                <th scope="col" className={TH_EMP}>Empresa</th>
                <th scope="col" className={TH_EMP}>RFC</th>
                <th scope="col" className={TH_EMP}>Contacto</th>
                <th scope="col" className={`${TH_EMP} text-right`}>Folios</th>
                <th scope="col" className={TH_EMP}>Estatus</th>
                <th scope="col" className={`${TH_EMP} text-right`}>Acciones</th>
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
                visibles.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-semibold text-slate-900">{e.nombre}</td>
                    <td className="px-4 py-2.5 font-mono text-xs tabular-nums text-slate-600">{e.rfc || '—'}</td>
                    <td className="px-4 py-2.5">
                      <div className="text-slate-900">{e.contacto || '—'}</div>
                      <div className="font-mono text-xs tabular-nums text-slate-500">{e.telefono}</div>
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-slate-700">{conteo.get(e.nombre) ?? 0}</td>
                    <td className="px-4 py-2.5">
                      <Badge tone={e.activa ? 'emerald' : 'neutral'} dot>{e.activa ? 'Activa' : 'Inactiva'}</Badge>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex justify-end gap-1.5">
                        <Button size="sm" onClick={() => setEditando(e)} aria-label={`Editar ${e.nombre}`}>
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Editar
                        </Button>
                        <Button size="sm" onClick={() => void alternar(e)} aria-label={`${e.activa ? 'Desactivar' : 'Activar'} ${e.nombre}`}>
                          <Power className="h-3.5 w-3.5" aria-hidden="true" /> {e.activa ? 'Desactivar' : 'Activar'}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
          {!loading && visibles.length === 0 && (
            <p className="px-4 py-12 text-center text-sm text-slate-500">No hay empresas con este filtro.</p>
          )}
        </div>
      </section>

      {editando && (
        <EmpresaForm
          empresa={editando === 'nueva' ? null : editando}
          existentes={items}
          onClose={() => setEditando(null)}
          onSave={async (datos) => {
            if (editando === 'nueva') {
              await create(datos);
              onNotify(`Empresa ${datos.nombre} creada.`);
            } else {
              await update(editando.id, datos);
              onNotify(`Empresa ${datos.nombre} actualizada.`);
            }
            setEditando(null);
          }}
        />
      )}
    </div>
  );
}

function EmpresaForm({
  empresa,
  existentes,
  onClose,
  onSave,
}: {
  empresa: Empresa | null;
  existentes: Empresa[];
  onClose: () => void;
  onSave: (datos: EmpresaInput) => Promise<void>;
}) {
  const [datos, setDatos] = useState<EmpresaInput>(
    empresa ? { nombre: empresa.nombre, rfc: empresa.rfc, contacto: empresa.contacto, telefono: empresa.telefono, activa: empresa.activa } : EMPRESA_VACIA,
  );
  const [errores, setErrores] = useState<Partial<Record<keyof EmpresaInput, string>>>({});
  const [saving, setSaving] = useState(false);
  const [fallo, setFallo] = useState<string | null>(null);

  const set = <K extends keyof EmpresaInput>(k: K, v: EmpresaInput[K]) => setDatos((d) => ({ ...d, [k]: v }));

  const validar = (): boolean => {
    const e: Partial<Record<keyof EmpresaInput, string>> = {};
    const nombre = datos.nombre.trim();
    if (!nombre) e.nombre = 'El nombre es obligatorio.';
    else if (existentes.some((x) => x.id !== empresa?.id && normEmp(x.nombre) === normEmp(nombre))) e.nombre = 'Ya existe una empresa con ese nombre.';
    const rfc = datos.rfc.trim().toUpperCase();
    if (rfc && !RFC_RE.test(rfc)) e.rfc = 'RFC no válido (12 o 13 caracteres).';
    if (datos.telefono.trim() && datos.telefono.replace(/\D/g, '').length < 10) e.telefono = 'Ingresa al menos 10 dígitos.';
    setErrores(e);
    return Object.keys(e).length === 0;
  };

  const enviar = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!validar()) return;
    setSaving(true);
    setFallo(null);
    try {
      await onSave({
        nombre: datos.nombre.trim(),
        rfc: datos.rfc.trim().toUpperCase(),
        contacto: datos.contacto.trim(),
        telefono: datos.telefono.trim(),
        activa: datos.activa,
      });
    } catch (e) {
      setFallo(e instanceof Error ? e.message : 'No se pudo guardar.');
      setSaving(false);
    }
  };

  return (
    <Modal
      title={empresa ? 'Editar empresa' : 'Nueva empresa'}
      description="Los folios se asocian a la empresa por su nombre."
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose} disabled={saving}>Cancelar</Button>
          <Button variant="primary" type="submit" form="form-empresa" disabled={saving}>
            {saving ? 'Guardando…' : 'Guardar'}
          </Button>
        </>
      }
    >
      <form id="form-empresa" onSubmit={(e) => void enviar(e)} noValidate className="space-y-3">
        <FormField id="emp-nombre" label="Nombre *" error={errores.nombre}>
          <input id="emp-nombre" className={INPUT_BASE} value={datos.nombre} onChange={(e) => set('nombre', e.target.value)} autoFocus aria-invalid={!!errores.nombre} />
        </FormField>
        <FormField id="emp-rfc" label="RFC" error={errores.rfc} hint="Opcional.">
          <input id="emp-rfc" className={`${INPUT_BASE} font-mono uppercase`} value={datos.rfc} onChange={(e) => set('rfc', e.target.value)} aria-invalid={!!errores.rfc} />
        </FormField>
        <div className="grid grid-cols-2 gap-3">
          <FormField id="emp-contacto" label="Contacto">
            <input id="emp-contacto" className={INPUT_BASE} value={datos.contacto} onChange={(e) => set('contacto', e.target.value)} />
          </FormField>
          <FormField id="emp-tel" label="Teléfono" error={errores.telefono}>
            <input id="emp-tel" inputMode="tel" className={`${INPUT_BASE} font-mono`} value={datos.telefono} onChange={(e) => set('telefono', e.target.value)} aria-invalid={!!errores.telefono} />
          </FormField>
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={datos.activa} onChange={(e) => set('activa', e.target.checked)} className="h-4 w-4 rounded border-slate-300" />
          Empresa activa
        </label>
        {fallo && <p role="alert" className="text-xs text-rose-700">{fallo}</p>}
      </form>
    </Modal>
  );
}
