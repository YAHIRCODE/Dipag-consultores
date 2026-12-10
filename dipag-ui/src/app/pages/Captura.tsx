import { ClipboardPaste, Save, TriangleAlert } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Chip } from '../../components/ui/Chip';
import { FormField, INPUT_BASE } from '../../components/ui/FormField';
import { get, send } from '../api';
import { Aviso, Tarjeta, Titulo, useDatos } from '../ui';
import type { Opcion, Perfil } from '../types';

const EJEMPLO = (p: Perfil) => `Expediente: ${p.expediente ?? 'T-001'}
Técnico: ${p.nombre}
Teléfono Técnico: 2461112233
Empresa: Empresa de prueba
Folio: F${String(Date.now()).slice(-6)}
Teléfono Cliente: 2469998877
Centro de Trabajo: Centro Tlaxcala
Domicilio: 19.31820, -98.23750
Terminal: 19.31880, -98.23800
Ubicación Técnico: 19.32800, -98.23750`;

type Extraido = Partial<Record<string, string>> & { empresaId?: number; confianza?: number };

const CAMPOS = [
  ['folio', 'Folio', true],
  ['centroTrabajo', 'Centro de trabajo', true],
  ['telefonoCliente', 'Teléfono del cliente', true],
  ['expediente', 'Expediente (del texto)', false],
  ['nombreTecnico', 'Nombre del técnico (del texto)', false],
  ['telefonoTecnico', 'Teléfono del técnico (del texto)', false],
  ['ubicacionDomicilio', 'Ubicación del domicilio', true],
  ['ubicacionTerminal', 'Ubicación de la terminal', true],
  ['ubicacionTecnico', 'Ubicación del técnico', true],
] as const;

export function Captura({ perfil, onCreado }: { perfil: Perfil; onCreado: (mensaje: string) => void }) {
  const catalogos = useDatos(() => get<{ empresas: { id_empresa: number; nombre: string }[]; opciones: Opcion[] }>('/folios/catalogos'));
  const [texto, setTexto] = useState('');
  const [datos, setDatos] = useState<Extraido | null>(null);
  const [avisos, setAvisos] = useState<string[]>([]);
  const [empresa, setEmpresa] = useState('');
  const [problema, setProblema] = useState('');
  const [usoApp, setUsoApp] = useState(false);
  const [marcadas, setMarcadas] = useState<number[]>([]);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const procesar = async () => {
    setOcupado(true);
    setError(null);
    try {
      const r = await send<{ datos: { datos: Extraido; advertencias: string[] } }>('POST', '/folios/procesar-texto', { texto });
      setDatos(r.datos.datos);
      setAvisos(r.datos.advertencias);
      setEmpresa(String(r.datos.datos.empresaId ?? ''));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setOcupado(false);
    }
  };

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    if (!datos) return;
    setOcupado(true);
    setError(null);
    try {
      await send('POST', '/folios/crear_folio', {
        folio_codigo: datos.folio,
        tipo_problema: problema,
        telefono_cliente: datos.telefonoCliente,
        centro_trabajo: datos.centroTrabajo,
        ubicacion_domicilio: datos.ubicacionDomicilio,
        ubicacion_terminal: datos.ubicacionTerminal,
        ubicacion_tecnico: datos.ubicacionTecnico,
        uso_app: usoApp,
        id_empresa: Number(empresa),
        opciones_memoria: marcadas,
        texto_original: texto,
      });
      onCreado(`Folio ${datos.folio} guardado.`);
    } catch (err) {
      setError((err as Error).message);
      setOcupado(false);
    }
  };

  return (
    <>
      <Titulo texto="Captura de folio" sub="Pega la cadena de texto, revisa los datos y marca las casillas." />
      <Aviso error={error ?? catalogos.error} />
      <Tarjeta paso={1} titulo="Cadena de texto" ayuda="Pega el texto tal como lo recibiste">
        <div className="space-y-3 p-5">
          <textarea
            aria-label="Cadena de texto"
            rows={10}
            value={texto}
            onChange={(e) => { setTexto(e.target.value); setDatos(null); }}
            className="w-full rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 font-mono text-xs leading-relaxed placeholder:text-slate-500 focus:border-solid focus:border-blue-600 focus:bg-white"
            placeholder="Expediente: …"
          />
          <div className="flex gap-2">
            <Button variant="primary" onClick={() => void procesar()} disabled={!texto.trim() || ocupado}><ClipboardPaste className="h-4 w-4" aria-hidden="true" />Extraer datos</Button>
            {/* Solo en desarrollo: en producción generaría folios con datos inventados */}
            {import.meta.env.DEV && <Button onClick={() => { setTexto(EJEMPLO(perfil)); setDatos(null); }}>Cargar ejemplo</Button>}
          </div>
        </div>
      </Tarjeta>

      {datos && (
        <form onSubmit={(e) => void guardar(e)} className="space-y-4">
          <Tarjeta
            paso={2}
            titulo="Datos extraídos"
            ayuda="Revisa y corrige lo que haga falta"
            acciones={<Badge tone={(datos.confianza ?? 0) >= 80 ? 'emerald' : 'amber'}>Confianza {datos.confianza ?? 0}%</Badge>}
          >
            <div className="space-y-4 p-5">
              {avisos.map((a) => (
                <p key={a} className="flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  <TriangleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />{a}
                </p>
              ))}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {CAMPOS.map(([clave, etiqueta, editable]) => (
                  <FormField key={clave} id={clave} label={editable ? `${etiqueta} *` : etiqueta}>
                    <input
                      id={clave}
                      className={INPUT_BASE}
                      required={editable}
                      readOnly={!editable}
                      value={datos[clave] ?? ''}
                      onChange={(e) => setDatos({ ...datos, [clave]: e.target.value })}
                    />
                  </FormField>
                ))}
                <FormField id="empresa" label="Empresa *" hint={datos.empresa ? `En el texto: ${datos.empresa}` : undefined}>
                  <select id="empresa" required className={INPUT_BASE} value={empresa} onChange={(e) => setEmpresa(e.target.value)}>
                    <option value="">Selecciona…</option>
                    {catalogos.datos?.empresas.map((x) => <option key={x.id_empresa} value={x.id_empresa}>{x.nombre}</option>)}
                  </select>
                </FormField>
              </div>
            </div>
          </Tarjeta>

          <Tarjeta paso={3} titulo="Cierre del servicio" ayuda="Tipo de problema, campo de memoria y uso de la app">
            <div className="space-y-4 p-5">
              <FormField id="problema" label="Tipo de problema *">
                <input id="problema" required list="problemas" className={INPUT_BASE} value={problema} onChange={(e) => setProblema(e.target.value)} />
                <datalist id="problemas">
                  {['Sin servicio', 'Intermitencia', 'Cambio de equipo', 'Instalación'].map((p) => <option key={p} value={p} />)}
                </datalist>
              </FormField>
              <div>
                <p id="memoria-titulo" className="mb-1 text-xs font-semibold text-slate-700">Campo de memoria</p>
                <div role="group" aria-labelledby="memoria-titulo" className="flex flex-wrap gap-2">
                {catalogos.datos?.opciones.map((o) => (
                  <Chip
                    key={o.id}
                    label={o.descripcion}
                    selected={marcadas.includes(o.id)}
                    onClick={() => setMarcadas((m) => (m.includes(o.id) ? m.filter((x) => x !== o.id) : [...m, o.id]))}
                  />
                ))}
                </div>
              </div>
              <label className="flex min-h-6 items-center gap-2 text-sm">
                <input type="checkbox" className="h-4 w-4 accent-blue-700" checked={usoApp} onChange={(e) => setUsoApp(e.target.checked)} /> Se usó la app de geolocalización
              </label>
              <Button variant="primary" type="submit" disabled={ocupado}><Save className="h-4 w-4" aria-hidden="true" />Guardar folio</Button>
            </div>
          </Tarjeta>
        </form>
      )}
    </>
  );
}
