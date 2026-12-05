import { CheckCircle2, ChevronRight, CircleHelp, Copy, FileSpreadsheet, FileText, Printer, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Chip } from '../../components/ui/Chip';
import { descargar, get } from '../api';
import { Aviso, Segmentos, Tabla, Tarjeta, Titulo, fechaHora, metros, plural, useDatos, type Avisar } from '../ui';
import type { Perfil } from '../types';

type Periodo = 'hoy' | 'todo';
interface PorCentro { centro_trabajo: string; total_folios: number; porcentaje: number }
interface PorEmpresa { id_empresa: number; expediente: string; compania: string; porcentaje: number; total: number }
interface PorTecnico { id_usuario: number; expediente: string; nombre: string; folio: string; fecha: string; distancia_metros: number | null; calificador: string }
interface Detalle { folio: string; zona: string; geo_cliente: string; geo_terminal: string; distancia_cliente_metros: number | null; distancia_terminal_metros: number | null }

/** El back-end manda "Técnico fuera de zona, uso de app de geolocalización": la insignia lleva la primera parte. */
function Calificador({ texto }: { texto: string }) {
  if (texto.startsWith('Técnico fuera')) {
    const [principal, ...resto] = texto.split(', ');
    return (
      <span className="flex flex-col items-start gap-0.5">
        <Badge tone="rose"><TriangleAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />{principal}</Badge>
        {resto.length > 0 && <span className="pl-1 text-xs text-slate-600">{resto.join(', ')}</span>}
      </span>
    );
  }
  if (texto === 'Dentro de zona') return <Badge tone="emerald"><CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />{texto}</Badge>;
  // "Sin coordenadas" u otro: no es ni bueno ni malo
  return <Badge tone="neutral"><CircleHelp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />{texto}</Badge>;
}

function PorNiveles({ periodo, onTodo, centroInicial }: { periodo: Periodo; onTodo: () => void; centroInicial: string | null }) {
  const [centro, setCentro] = useState(centroInicial);
  const [empresa, setEmpresa] = useState<PorEmpresa | null>(null);
  const [tecnico, setTecnico] = useState<PorTecnico | null>(null);
  const base = '/reportes-avanzados';
  const ruta = tecnico
    ? `${base}/detalle-tecnico/${tecnico.id_usuario}?periodo=${periodo}&empresa=${empresa!.id_empresa}&centro=${encodeURIComponent(centro!)}`
    : empresa
      ? `${base}/por-tecnico/${empresa.id_empresa}?periodo=${periodo}&centro=${encodeURIComponent(centro!)}`
      : centro
        ? `${base}/por-empresa/${encodeURIComponent(centro)}?periodo=${periodo}`
        : `${base}/por-centro-trabajo?periodo=${periodo}`;
  const nivel = tecnico ? 4 : empresa ? 3 : centro ? 2 : 1;
  // El nivel viaja junto con los datos para no pintar filas de otro nivel
  const { datos, error, recargar } = useDatos(async () => ({ nivel, filas: await get<unknown[]>(ruta) }), ruta);
  const filas = datos?.nivel === nivel ? datos.filas : null;

  const ir = (n: number) => {
    if (n < 4) setTecnico(null);
    if (n < 3) setEmpresa(null);
    if (n < 2) setCentro(null);
  };
  const migas = ['Centros de trabajo', centro, empresa?.compania, tecnico?.nombre].filter(Boolean) as string[];
  const max = nivel === 1 && filas ? Math.max(1, ...(filas as PorCentro[]).map((c) => c.total_folios)) : 1;
  const sinFolios = periodo === 'hoy' ? (
    <>
      <span>Hoy no hay folios aquí.</span>
      <Button size="sm" onClick={onTodo}>Ver todo el histórico</Button>
    </>
  ) : 'Sin folios en el periodo.';
  const ayudas = [
    'Haz clic en un centro para ver sus compañías',
    'Haz clic en una compañía para ver a sus técnicos',
    'Haz clic en un técnico para ver sus folios',
    tecnico ? `Folio elegido: ${tecnico.folio}` : undefined,
  ];

  return (
    <>
      <nav className="flex flex-wrap items-center gap-1 text-sm" aria-label="Niveles del reporte">
        {migas.map((m, i) => (
          <span key={i} className="flex min-w-0 items-center gap-1">
            {i > 0 && <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />}
            <button
              type="button"
              onClick={() => ir(i + 1)}
              aria-current={i === migas.length - 1 ? 'page' : undefined}
              className={`min-h-9 max-w-[16rem] truncate rounded-md px-2 py-1 md:min-h-0 ${i === migas.length - 1 ? 'bg-white font-semibold shadow-card' : 'text-blue-700 hover:bg-white'}`}
              title={m}
            >
              {m}
            </button>
          </span>
        ))}
      </nav>
      <Aviso error={error} onReintentar={recargar} />
      <Tarjeta titulo={['Folios por centro de trabajo', 'Reporte por compañía', 'Reporte por técnico', 'Folios del técnico'][nivel - 1]} ayuda={ayudas[nivel - 1]}>
        {nivel === 1 && (
          <Tabla
            columnas={['Centro de trabajo', 'Gráfica', 'Folios', '%']}
            vacio={sinFolios}
            onFila={(i) => setCentro((filas as PorCentro[])[i].centro_trabajo)}
            nombreFila={(i) => `Ver ${(filas as PorCentro[])[i].centro_trabajo}`}
            filas={(filas as PorCentro[] | null)?.map((c) => [
              c.centro_trabajo,
              <div className="w-24 border-l border-slate-300 sm:w-40 xl:w-72" aria-hidden="true"><div className="h-4 rounded-r bg-chart-1" style={{ width: `${(c.total_folios / max) * 100}%` }} /></div>,
              <span className="font-semibold tabular-nums">{c.total_folios}</span>,
              <span className="tabular-nums text-slate-600">{c.porcentaje}%</span>,
            ]) ?? null}
          />
        )}
        {nivel === 2 && (
          <Tabla
            columnas={['Compañía', 'Expediente empresa', '% del periodo', 'Total']}
            vacio={sinFolios}
            onFila={(i) => setEmpresa((filas as PorEmpresa[])[i])}
            nombreFila={(i) => `Ver ${(filas as PorEmpresa[])[i].compania}`}
            filas={(filas as PorEmpresa[] | null)?.map((e) => [
              e.compania,
              e.expediente,
              <span className="tabular-nums">{e.porcentaje}%</span>,
              <span className="font-semibold tabular-nums">{e.total}</span>,
            ]) ?? null}
          />
        )}
        {nivel === 3 && (
          <Tabla
            columnas={['Nombre', 'Folio', 'Calificador', 'Distancia', 'Fecha', 'Expediente']}
            vacio={sinFolios}
            onFila={(i) => setTecnico((filas as PorTecnico[])[i])}
            nombreFila={(i) => `Ver folios de ${(filas as PorTecnico[])[i].nombre} desde el folio ${(filas as PorTecnico[])[i].folio}`}
            filas={(filas as PorTecnico[] | null)?.map((t) => [
              t.nombre,
              <span className="font-mono">{t.folio}</span>,
              <Calificador texto={t.calificador} />,
              <span className="tabular-nums">{metros(t.distancia_metros)}</span>,
              fechaHora(t.fecha),
              t.expediente,
            ]) ?? null}
          />
        )}
        {nivel === 4 && (
          <Tabla
            columnas={['Folio', 'Centro', 'Geo cliente', 'Geo terminal', 'Técnico → cliente', 'Técnico → terminal']}
            vacio={sinFolios}
            filaActiva={(filas as Detalle[] | null)?.findIndex((d) => d.folio === tecnico?.folio)}
            filas={(filas as Detalle[] | null)?.map((d) => [
              <span className="font-mono">{d.folio}</span>,
              d.zona,
              <span className="font-mono text-xs">{d.geo_cliente}</span>,
              <span className="font-mono text-xs">{d.geo_terminal}</span>,
              <span className="tabular-nums">{metros(d.distancia_cliente_metros)}</span>,
              <span className="tabular-nums">{metros(d.distancia_terminal_metros)}</span>,
            ]) ?? null}
          />
        )}
      </Tarjeta>
    </>
  );
}

const COLUMNAS = [
  ['expediente', 'Expediente'],
  ['tecnico', 'Técnico'],
  ['folio', 'Folio'],
  ['empresa', 'Empresa'],
  ['centro_trabajo', 'Centro de trabajo'],
  ['fecha_creacion', 'Fecha'],
  ['uso_app', 'Uso de app'],
  ['tipo_problema', 'Tipo de problema'],
  ['campo_memoria', 'Campo de memoria'],
] as const;
type Fila = Record<(typeof COLUMNAS)[number][0], string>;

const escapar = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// Una celda que empieza con = + - @ se ejecutaría como fórmula en una hoja de cálculo
const celdaSegura = (s: string) => (/^[=+\-@\t\r]/.test(s) ? `'${s}` : s);

async function copiarAlPortapapeles(texto: string) {
  try {
    if (navigator.clipboard) return await navigator.clipboard.writeText(texto);
  } catch {
    // Sin permiso o sin foco: se intenta el método clásico
  }
  // En intranet sin HTTPS el navegador no expone navigator.clipboard
  const area = document.createElement('textarea');
  area.value = texto;
  document.body.appendChild(area);
  area.select();
  const ok = document.execCommand('copy');
  area.remove();
  if (!ok) throw new Error('copy');
}

function General({ onAviso }: { onAviso: Avisar }) {
  const { datos, error, recargar } = useDatos(() => get<Fila[]>('/reportes/general'));
  const [elegidas, setElegidas] = useState<string[]>(COLUMNAS.map(([k]) => k));
  const columnas = COLUMNAS.filter(([k]) => elegidas.includes(k));
  const matriz = () => [columnas.map(([, t]) => t as string), ...(datos ?? []).map((f) => columnas.map(([k]) => String(f[k] ?? '')))];
  const vacio = !datos?.length || !columnas.length;

  const copiar = async () => {
    try {
      await copiarAlPortapapeles(matriz().map((r) => r.map((c) => celdaSegura(c).replace(/[\t\n]/g, ' ')).join('\t')).join('\n'));
      onAviso('Reporte copiado: pégalo en Excel o en un correo.');
    } catch {
      onAviso('No se pudo copiar. Usa CSV o Excel.', 'error');
    }
  };
  const csv = () => {
    const texto = matriz().map((r) => r.map((c) => `"${celdaSegura(c).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['﻿', texto], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'reporte-general.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const excel = () => void descargar(`/reportes/exportar/excel?columnas=${elegidas.join(',')}`, 'reporte-general.xlsx').catch((e: Error) => onAviso(e.message, 'error'));
  const imprimir = () => {
    const w = window.open('', '_blank');
    if (!w) return onAviso('Permite las ventanas emergentes para imprimir.', 'error');
    const [cab, ...filas] = matriz();
    const tr = (r: string[], t: string) => `<tr>${r.map((c) => `<${t}>${escapar(c)}</${t}>`).join('')}</tr>`;
    w.document.write(`<!doctype html><meta charset="utf-8"><title>Reporte general</title><style>@page{size:landscape}body{font:11px Arial}table{border-collapse:collapse;width:100%}th,td{border:1px solid #ccc;padding:4px;text-align:left}</style><h2>Reporte general de folios</h2><table><thead>${tr(cab, 'th')}</thead><tbody>${filas.map((f) => tr(f, 'td')).join('')}</tbody></table>`);
    w.document.close();
    w.print();
  };

  return (
    <>
      <Aviso error={error} onReintentar={recargar} />
      <Tarjeta titulo="Columnas" ayuda="Elige qué incluir al copiar o exportar">
        <div className="flex flex-wrap gap-2 p-5">
          {COLUMNAS.map(([k, t]) => (
            <Chip key={k} label={t} selected={elegidas.includes(k)} onClick={() => setElegidas((e) => (e.includes(k) ? e.filter((x) => x !== k) : [...e, k]))} />
          ))}
        </div>
      </Tarjeta>
      <Tarjeta
        titulo={`Reporte general · ${plural(datos?.length ?? 0, 'folio', 'folios')}`}
        ayuda={columnas.length ? undefined : 'Elige al menos una columna para exportar.'}
        acciones={
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" disabled={vacio} onClick={() => void copiar()}><Copy className="h-3.5 w-3.5" aria-hidden="true" />Copiar</Button>
            <Button size="sm" disabled={vacio} onClick={csv}><FileText className="h-3.5 w-3.5" aria-hidden="true" />CSV</Button>
            <Button size="sm" disabled={vacio} onClick={excel}><FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />Excel</Button>
            <Button size="sm" disabled={vacio} onClick={imprimir}><Printer className="h-3.5 w-3.5" aria-hidden="true" />Imprimir / PDF</Button>
          </div>
        }
      >
        <Tabla
          columnas={columnas.map(([, t]) => t)}
          vacio="Aún no hay folios."
          filas={datos?.map((f) => columnas.map(([k]) => (k === 'folio' ? <span className="font-mono">{f[k]}</span> : f[k]))) ?? null}
        />
      </Tarjeta>
    </>
  );
}

export function Reportes({ perfil, centroInicial, onAviso }: { perfil: Perfil; centroInicial: string | null; onAviso: Avisar }) {
  const niveles = perfil.permisos.includes('reportes_avanzados');
  const general = perfil.permisos.includes('reportes');
  const [pestana, setPestana] = useState(niveles ? 'niveles' : 'general');
  // Desde el pastel se llega con todo el histórico, igual que la gráfica
  const [periodo, setPeriodo] = useState<Periodo>(centroInicial ? 'todo' : 'hoy');

  return (
    <>
      <Titulo texto="Reportes" sub={pestana === 'niveles' ? 'Del centro de trabajo hasta cada folio' : 'Todos los folios, listos para exportar'}>
        {niveles && general && (
          <Segmentos etiqueta="Tipo de reporte" valor={pestana} onCambio={setPestana} opciones={[['niveles', 'Por niveles'], ['general', 'General']]} />
        )}
        {pestana === 'niveles' && (
          <Segmentos etiqueta="Periodo" valor={periodo} onCambio={setPeriodo} opciones={[['hoy', 'Hoy'], ['todo', 'Todo']]} />
        )}
      </Titulo>
      {/* Por niveles queda montado al ir a General: así no se pierde el lugar en el recorrido */}
      {niveles && (
        <div hidden={pestana !== 'niveles'} className="space-y-5">
          <PorNiveles periodo={periodo} onTodo={() => setPeriodo('todo')} centroInicial={centroInicial} />
        </div>
      )}
      {pestana === 'general' && <General onAviso={onAviso} />}
    </>
  );
}
