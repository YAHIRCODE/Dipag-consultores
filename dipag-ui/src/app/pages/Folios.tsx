import { Search } from 'lucide-react';
import { useCallback, useState } from 'react';
import { Chip } from '../../components/ui/Chip';
import { Drawer } from '../../components/ui/Drawer';
import { INPUT_BASE } from '../../components/ui/FormField';
import { get, send } from '../api';
import { Aviso, Cargando, ESTADOS, EstadoFolio, Tabla, Tarjeta, Titulo, fechaHora, useDatos } from '../ui';
import type { Estado, Folio, Perfil } from '../types';

function Detalle({ id, perfil, onClose, onCambio }: { id: number; perfil: Perfil; onClose: () => void; onCambio: () => void }) {
  const { datos: f, error, recargar } = useDatos(() => get<Folio>(`/folios/listar/${id}`), String(id));
  const [fallo, setFallo] = useState<string | null>(null);
  const puedeEditar = perfil.rol === 'tecnico' && f?.usuario?.id_usuario === perfil.id_usuario;

  const cambiar = async (status: Estado) => {
    setFallo(null);
    try {
      await send('PUT', `/folios/actualizar/${id}`, { status });
      recargar();
      onCambio();
    } catch (e) {
      setFallo((e as Error).message);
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
            <select aria-label="Estado" className={INPUT_BASE} value={f.status} onChange={(e) => void cambiar(e.target.value as Estado)}>
              {Object.entries(ESTADOS).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
          ) : (
            <EstadoFolio estado={f.status} />
          )}
          {grupos.map(([grupo, filas]) => (
            <div key={grupo}>
              <h3 className="mb-2 text-sm font-semibold">{grupo}</h3>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl border border-slate-200 p-4 text-sm">
                {filas.map(([t, v]) => (
                  <div key={t}>
                    <dt className="text-xs text-slate-500">{t}</dt>
                    <dd className="font-medium text-slate-900">{v || '—'}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
          <div>
            <h3 className="mb-2 text-sm font-semibold">Texto original</h3>
            <pre className="whitespace-pre-wrap rounded-xl bg-brand p-4 font-mono text-xs leading-relaxed text-slate-200">{f.texto_original ?? 'Sin texto guardado.'}</pre>
          </div>
        </>
      )}
    </Drawer>
  );
}

export function Folios({ perfil }: { perfil: Perfil }) {
  const { datos, error, recargar } = useDatos(() => get<Folio[]>('/folios/listar_folios'));
  const [busqueda, setBusqueda] = useState('');
  const [abierto, setAbierto] = useState<number | null>(null);
  const cerrar = useCallback(() => setAbierto(null), []);
  const q = busqueda.toLowerCase();
  const [estado, setEstado] = useState<Estado | null>(null);
  const encontrados = datos?.filter((f) => `${f.folio_codigo} ${f.empresa?.nombre} ${f.centro_trabajo} ${f.usuario?.nombre}`.toLowerCase().includes(q));
  const visibles = encontrados
    ?.filter((f) => !estado || f.status === estado)
    .sort((a, b) => b.id_folio - a.id_folio);

  return (
    <>
      <Titulo texto={perfil.rol === 'tecnico' ? 'Mis folios' : 'Folios'} sub={visibles ? `${visibles.length} registros` : undefined}>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" aria-hidden="true" />
          <input aria-label="Buscar" placeholder="Buscar folio, técnico, empresa…" className={`${INPUT_BASE} !w-72 !pl-9`} value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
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
          vacio="No hay folios que coincidan."
          columnas={['Folio', 'Técnico', 'Empresa', 'Centro', 'Estado', 'Registro']}
          onFila={(i) => setAbierto(visibles![i].id_folio)}
          filas={visibles?.map((f) => [
            <span className="font-mono">{f.folio_codigo ?? f.id_folio}</span>,
            f.usuario?.nombre ?? '—',
            f.empresa?.nombre ?? '—',
            f.centro_trabajo,
            <EstadoFolio estado={f.status} />,
            fechaHora(f.fecha_creacion),
          ]) ?? null}
        />
      </Tarjeta>
      {abierto !== null && <Detalle id={abierto} perfil={perfil} onClose={cerrar} onCambio={recargar} />}
    </>
  );
}
