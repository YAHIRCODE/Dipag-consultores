import { CheckCircle2, ClipboardPaste, Clock, MapPinOff, PartyPopper, RefreshCw, SquarePen } from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { get } from '../api';
import { Aviso, Cargando, Cifra, EstadoFolio, Tabla, Tarjeta, Titulo, metros, plural, useDatos } from '../ui';
import type { MiTrabajo as Resumen, Perfil } from '../types';

/** Tiempo transcurrido, corto: "25 min", "3 h", "2 d". */
function antiguedad(iso: string) {
  const min = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (min < 60) return `${min} min`;
  return min < 1440 ? `${Math.floor(min / 60)} h` : `${Math.floor(min / 1440)} d`;
}

/** Panel del técnico: solo su trabajo, con lo que le falta para terminar. */
export function MiTrabajo({ perfil, onAbrir, onCapturar }: { perfil: Perfil; onAbrir: (id: number) => void; onCapturar?: () => void }) {
  const { datos, error, recargar } = useDatos(() => get<Resumen>('/folios/mi-trabajo'));
  const fuera = datos?.por_terminar.filter((f) => f.fuera_de_zona).length ?? 0;

  return (
    <>
      <Titulo texto="Mi trabajo" sub={`Hola, ${perfil.nombre}`}>
        <Button size="sm" onClick={recargar}><RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Actualizar</Button>
        {onCapturar && <Button size="sm" variant="primary" onClick={onCapturar}><ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" /> Capturar folio</Button>}
      </Titulo>
      <Aviso error={error} onReintentar={recargar} />

      {datos ? (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Cifra etiqueta="Por terminar" valor={datos.pendientes_total} nota={`${datos.total.proceso} en proceso · ${datos.total.no_terminado} sin terminar`} icono={Clock} tono="amber" />
            <Cifra etiqueta="Finalizados hoy" valor={datos.hoy.finalizados} nota={`${plural(datos.total.finalizado, 'finalizado', 'finalizados')} en total`} icono={CheckCircle2} tono="emerald" />
            <Cifra etiqueta="Capturados hoy" valor={datos.hoy.capturados} nota={`${datos.hoy.pendientes} aún sin cerrar`} icono={SquarePen} />
            <Cifra etiqueta="Fuera de zona" valor={fuera} nota={`Más de ${datos.radio_zona_metros} m del domicilio`} icono={MapPinOff} tono={fuera ? 'rose' : 'emerald'} />
          </div>

          <Tarjeta
            titulo="Por terminar"
            ayuda={datos.pendientes_total > datos.por_terminar.length
              ? `Los ${datos.por_terminar.length} más antiguos de ${datos.pendientes_total}. Empieza por arriba`
              : 'Del más antiguo al más reciente: empieza por arriba'}
          >
            {datos.por_terminar.length ? (
              <Tabla
                columnas={['Folio', 'Empresa y centro', 'Problema', 'Estado', 'Abierto hace', 'Zona']}
                onFila={(i) => onAbrir(datos.por_terminar[i].id_folio)}
                nombreFila={(i) => `Abrir folio ${datos.por_terminar[i].folio_codigo ?? datos.por_terminar[i].id_folio}`}
                filas={datos.por_terminar.map((f) => [
                  <span className="font-mono">{f.folio_codigo ?? f.id_folio}</span>,
                  <span className="block leading-tight">
                    {f.empresa ?? '—'}
                    <span className="block text-xs text-slate-500">{f.centro_trabajo}</span>
                  </span>,
                  f.tipo_problema,
                  <EstadoFolio estado={f.status} />,
                  antiguedad(f.fecha_creacion),
                  f.fuera_de_zona === null
                    ? <span className="text-slate-500">Sin coordenadas</span>
                    : f.fuera_de_zona
                      ? <Badge tone="rose">Fuera · {metros(f.distancia_metros)}</Badge>
                      : <Badge tone="emerald">En zona</Badge>,
                ])}
              />
            ) : (
              <p className="flex items-center justify-center gap-2 p-8 text-sm text-slate-600">
                <PartyPopper className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                No tienes folios pendientes. ¡Buen trabajo!
              </p>
            )}
          </Tarjeta>
        </>
      ) : (
        !error && <Cargando />
      )}
    </>
  );
}
