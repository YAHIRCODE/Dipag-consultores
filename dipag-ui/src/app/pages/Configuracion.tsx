import { useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { INPUT_BASE } from '../../components/ui/FormField';
import { get, send } from '../api';
import { Aviso, Tabla, Tarjeta, Titulo, useDatos, type Avisar } from '../ui';
import type { Opcion } from '../types';

function Ajuste({ ruta, titulo, ayuda, max, onAviso }: { ruta: string; titulo: string; ayuda: string; max?: number; onAviso: Avisar }) {
  const { datos, error } = useDatos(() => get<{ valor: number }>(ruta), ruta);
  const [valor, setValor] = useState<string | null>(null);
  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await send('PUT', ruta, { valor: Number(valor ?? datos?.valor) });
      onAviso(`${titulo}: guardado.`);
    } catch (err) {
      onAviso((err as Error).message, 'error');
    }
  };
  return (
    <Tarjeta titulo={titulo} ayuda={ayuda}>
      <form onSubmit={(e) => void guardar(e)} className="space-y-2 p-5">
        <div className="flex gap-2">
          <input aria-label={titulo} type="number" min={1} max={max} required className={`${INPUT_BASE} !w-32`} value={valor ?? datos?.valor ?? ''} onChange={(e) => setValor(e.target.value)} />
          <Button variant="primary" type="submit">Guardar</Button>
        </div>
        <Aviso error={error} />
      </form>
    </Tarjeta>
  );
}

export function Configuracion({ onAviso, demo }: { onAviso: Avisar; demo?: boolean }) {
  const { datos, error, recargar } = useDatos(() => get<Opcion[]>('/opciones-memoria'));
  const [nueva, setNueva] = useState('');

  const cambiar = async (accion: () => Promise<unknown>) => {
    try {
      await accion();
      recargar();
    } catch (e) {
      onAviso((e as Error).message, 'error');
    }
  };

  return (
    <>
      <Titulo texto="Configuración" sub="Ajustes del panel, del calificador y de la captura" />
      <div className="grid gap-4 md:grid-cols-2">
        <Ajuste ruta="/configuracion/limite-folios" titulo="Folios recientes en el Panel" ayuda="Cuántos folios del día muestra la tabla del Panel (1 a 100)." max={100} onAviso={onAviso} />
        <Ajuste ruta="/configuracion/radio-zona" titulo="Radio de zona (metros)" ayuda="Si el técnico está más lejos del domicilio, el folio sale fuera de zona. Los reportes usan siempre el radio guardado." onAviso={onAviso} />
      </div>
      <Tarjeta titulo="Casillas del campo de memoria">
        <form
          onSubmit={(e) => { e.preventDefault(); void cambiar(async () => { await send('POST', '/opciones-memoria', { descripcion: nueva }); setNueva(''); }); }}
          className="flex gap-2 p-5"
        >
          {/* En la demo pública no se agregan casillas: el texto libre lo verían los demás visitantes */}
          <input aria-label="Nueva casilla" required disabled={demo} placeholder={demo ? 'No disponible en la demo pública' : 'Nueva casilla…'} className={INPUT_BASE} value={nueva} onChange={(e) => setNueva(e.target.value)} />
          <Button variant="primary" type="submit" disabled={demo}>Agregar</Button>
        </form>
        <Aviso error={error} onReintentar={recargar} />
        <Tabla
          columnas={['Casilla', 'Estado', '']}
          vacio="Aún no hay casillas. Agrega la primera arriba."
          filas={datos?.map((o) => [
            o.descripcion,
            o.activo ? 'Visible' : 'Oculta',
            <Button size="sm" onClick={() => void cambiar(() => send('PATCH', `/opciones-memoria/${o.id}`, { activo: !o.activo }))}>{o.activo ? 'Ocultar' : 'Mostrar'}</Button>,
          ]) ?? null}
        />
      </Tarjeta>
    </>
  );
}
