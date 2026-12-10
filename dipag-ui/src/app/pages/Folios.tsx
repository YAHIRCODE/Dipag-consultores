import { Search } from 'lucide-react';
import { useCallback, useState } from 'react';
import { Chip } from '../../components/ui/Chip';
import { Drawer } from '../../components/ui/Drawer';
import { FormField, INPUT_BASE } from '../../components/ui/FormField';
import { get, send } from '../api';
import { Aviso, Cargando, ESTADOS, EstadoFolio, Tabla, Tarjeta, Titulo, fechaHora, plural, useDatos, type Avisar } from '../ui';
import type { Estado, Folio, Perfil } from '../types';

function Detalle({ id, perfil, onClose, onCambio, onAviso }: { id: number; perfil: Perfil; onClose: () => void; onCambio: () => void; onAviso: Avisar }) {
  const { datos: f, error, recargar } = useDatos(() => get<Folio>(`/folios/listar/${id}`), String(id));
  const [fallo, setFallo] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const puedeEditar = perfil.rol === 'tecnico' && f?.usuario?.id_usuario === perfil.id_usuario;

  const cambiar = async (status: Estado) => {
    setFallo(null);
    setGuardando(true);
    try {
      await send('PUT', `/folios/actualizar/${id}`, { status });
      onAviso(`Folio ${f?.folio_codigo ?? id}: estado cambiado a ${ESTADOS[status]}.`);
      recargar();
      onCambio();
    } catch (e) {
      setFallo((e as Error).message);
    } finally {
      setGuardando(false);
    }
  };

  const grupos: [string, [string, string | null | undefined][]][] = f
    ? [
        ['Servicio', [
          ['Técnico', `${f.usuario?.nombre ?? '—'} (${f.usuario?.expediente ?? '—'})`],
          ['Empresa', f.empresa?.nombre],
          ['Centro de trabajo', f.centro_trabajo],
          ['Tipo de problema', f.tipo_problema],
          ['Campo de memoria', f.campo_memoria],
          ['Teléfono del cliente', f.telefono_cliente],
          ['Registro', fechaHora(f.fecha_creacion)],
        ]],
        ['Ubicaciones', [
          ['Domicilio', f.ubicacion_domicilio],
          ['Terminal', f.ubicacion_terminal],
          ['Ubicación del técnico', f.ubicacion_tecnico],
          ['Uso de app', f.uso_app ? 'Sí' : 'No'],
        ]],
      ]
    : [];

  return (
    <Drawer title={`Folio ${f?.folio_codigo ?? id}`} onClose={onClose}>
      <Aviso error={error ?? fallo} />
      {!f && !error && <Cargando />}
      {f && (
        <>
          {puedeEditar ? (
            <FormField id="folio-estado" label="Estado del folio" hint={guardando ? 'Guardando…' : 'El cambio se guarda al elegirlo.'}>
              <select id="folio-estado" disabled={guardando} className={INPUT_BASE} value={f.status} onChange={(e) => void cambiar(e.target.value as Estado)}>
                {Object.entries(ESTADOS).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
              </select>
            </FormField>
          ) : (
            <EstadoFolio estado={f.status} />
          )}
          {grupos.map(([grupo, filas]) => (
            <div key={grupo}>
              <h3 className="mb-2 text-sm font-semibold">{grupo}</h3>
              <dl className="grid grid-cols-1 gap-x-4 gap-y-3 rounded-xl border border-slate-200 p-4 text-sm min-[420px]:grid-cols-2">
                {filas.map(([t, v]) => (
                  <div key={t} className="min-w-0">
                    <dt className="text-xs text-slate-600">{t}</dt>
                    <dd className="font-medium text-slate-900 [overflow-wrap:anywhere]">{v || '—'}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
          <div>
            <h3 className="mb-2 text-sm font-semibold">Texto original</h3>
            <pre className="whitespace-pre-wrap rounded-xl bg-brand p-4 font-mono text-xs leading-relaxed text-slate-200 [overflow-wrap:anywhere]">{f.texto_original ?? 'Sin texto guardado.'}</pre>
          </div>
        </>
      )}
    </Drawer>
  );
}

export function Folios({ perfil, onAviso, abrirId = null }: { perfil: Perfil; onAviso: Avisar; abrirId?: number | null }) {
  const { datos, error, recargar } = useDatos(() => get<Folio[]>('/folios/listar_folios'));
  const [busqueda, setBusqueda] = useState('');
  const [abierto, setAbierto] = useState<number | null>(abrirId);
  const cerrar = useCallback(() => setAbierto(null), []);
  const q = busqueda.toLowerCase();
  const [estado, setEstado] = useState<Estado | null>(null);
  // El técnico solo ve sus folios: la columna Técnico repetiría su nombre
  const propios = perfil.rol === 'tecnico';
  const encontrados = datos?.filter((f) => `${f.folio_codigo} ${f.empresa?.nombre} ${f.centro_trabajo} ${f.usuario?.nombre}`.toLowerCase().includes(q));
  const visibles = encontrados
    ?.filter((f) => !estado || f.status === estado)
    .sort((a, b) => b.id_folio - a.id_folio);

  return (
    <>
      <Titulo texto={propios ? 'Mis folios' : 'Folios'} sub={visibles ? plural(visibles.length, 'registro', 'registros') : undefined}>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" aria-hidden="true" />
          <input aria-label="Buscar folios" placeholder="Buscar folio, técnico, empresa…" className={`${INPUT_BASE} !pl-9`} value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
        </div>
      </Titulo>
      <Aviso error={error} onReintentar={recargar} />
      {encontrados && (
        <div className="flex flex-wrap gap-2">
          <Chip label="Todos" count={encontrados.length} selected={!estado} onClick={() => setEstado(null)} />
          {(Object.keys(ESTADOS) as Estado[]).map((e) => (
            <Chip key={e} label={ESTADOS[e]} count={encontrados.filter((f) => f.status === e).length} selected={estado === e} onClick={() => setEstado(e)} />
          ))}
        </div>
      )}
      <Tarjeta>
        <Tabla
          vacio={busqueda || estado ? 'No hay folios que coincidan.' : propios ? 'Aún no capturas folios.' : 'Aún no hay folios.'}
          columnas={propios ? ['Folio', 'Empresa', 'Centro', 'Estado', 'Registro'] : ['Folio', 'Técnico', 'Empresa', 'Centro', 'Estado', 'Registro']}
          onFila={(i) => setAbierto(visibles![i].id_folio)}
          nombreFila={(i) => `Abrir folio ${visibles![i].folio_codigo ?? visibles![i].id_folio}`}
          filas={visibles?.map((f) => [
            <span className="font-mono">{f.folio_codigo ?? f.id_folio}</span>,
            ...(propios ? [] : [f.usuario?.nombre ?? '—']),
            f.empresa?.nombre ?? '—',
            f.centro_trabajo,
            <EstadoFolio estado={f.status} />,
            fechaHora(f.fecha_creacion),
          ]) ?? null}
        />
      </Tarjeta>
      {abierto !== null && <Detalle id={abierto} perfil={perfil} onClose={cerrar} onCambio={recargar} onAviso={onAviso} />}
    </>
  );
}
