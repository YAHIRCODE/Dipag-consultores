import { ClipboardPaste, Eraser, FileInput, Loader2, Sparkles } from 'lucide-react';
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { Chip } from '../../components/ui/Chip';
import { loadMemory, rememberValues, suggest, type Memory } from '../../lib/memory';
import { normalizeText, parseIngesta, SAMPLE_TEXT } from '../../lib/parser';
import type { Folio, NewFolioInput, Zona } from '../../types';
import { ConfidenceChip } from './ConfidenceChip';
import { FieldRow, INPUT_CLASS } from './FieldRow';

interface IngestaPageProps {
  tecnico: string;
  zona: Zona;
  onCreate: (input: NewFolioInput) => Promise<Folio>;
  onCreated: (folio: Folio) => void;
}

interface Draft {
  expediente: string;
  folio: string;
  empresa: string;
  centroTrabajo: string;
  telefonos: string[];
  telefonosSel: string[];
  ubicaciones: string[];
  ubicacionesSel: string[];
}

const EMPTY_DRAFT: Draft = {
  expediente: '',
  folio: '',
  empresa: '',
  centroTrabajo: '',
  telefonos: [],
  telefonosSel: [],
  ubicaciones: [],
  ubicacionesSel: [],
};

const toggle = (list: string[], value: string) =>
  list.includes(value) ? list.filter((x) => x !== value) : [...list, value];

export function IngestaPage({ tecnico, zona, onCreate, onCreated }: IngestaPageProps) {
  const [text, setText] = useState('');
  const [runId, setRunId] = useState(0);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [memory, setMemory] = useState<Memory>(() => loadMemory());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const deferredText = useDeferredValue(text);
  const parsed = useMemo(() => parseIngesta(deferredText), [deferredText]);
  const hasText = text.trim().length > 0;

  // Cada extracción nueva (al escribir o al pulsar "Procesar") reinicia el borrador editable.
  useEffect(() => {
    setDraft({
      expediente: parsed.expediente,
      folio: parsed.folio,
      empresa: parsed.empresa,
      centroTrabajo: parsed.centroTrabajo,
      telefonos: parsed.telefonos,
      telefonosSel: parsed.telefonos,
      ubicaciones: parsed.ubicaciones,
      ubicacionesSel: parsed.ubicaciones.slice(0, 1),
    });
  }, [parsed, runId]);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));

  const missing = [
    !draft.expediente.trim() && 'expediente',
    !draft.folio.trim() && 'folio',
    !draft.empresa.trim() && 'empresa',
  ].filter(Boolean) as string[];

  const empresaSug = suggest(memory.empresas, draft.empresa);
  const centroSug = suggest(memory.centros, draft.centroTrabajo);
  const ubicSug = suggest(memory.ubicaciones, '', draft.ubicaciones);

  const process = () => {
    setText((t) => normalizeText(t));
    setRunId((n) => n + 1);
  };

  const clear = () => {
    setText('');
    setError(null);
  };

  const confirm = async () => {
    if (missing.length > 0 || saving) return;
    setSaving(true);
    setError(null);
    try {
      const ubicaciones = draft.ubicacionesSel;
      const created = await onCreate({
        folio: draft.folio.trim(),
        expediente: draft.expediente.trim(),
        empresa: draft.empresa.trim(),
        centroTrabajo: draft.centroTrabajo.trim(),
        tecnico,
        zona,
        ubicacion: ubicaciones[0] ?? '',
        telefonos: draft.telefonosSel,
        textoOriginal: text.trim(),
        tags: [draft.empresa.trim(), draft.centroTrabajo.trim()].filter(Boolean),
      });
      setMemory((m) => rememberValues(m, { empresa: draft.empresa, centro: draft.centroTrabajo, ubicaciones }));
      clear();
      onCreated(created);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo crear el folio. Intenta de nuevo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold leading-tight text-slate-900">Captura de folios</h1>
        <p className="text-sm text-slate-500">Pega el texto del reporte. Los campos se extraen al momento y puedes corregirlos antes de crear el folio.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Entrada */}
        <section className="flex flex-col rounded-lg border border-slate-200 bg-white" aria-label="Texto de origen">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <ClipboardPaste className="h-4 w-4 text-slate-400" aria-hidden="true" />
              Texto sin estructurar
            </h2>
            <span className="text-xs tabular-nums text-slate-400">{text.length} caracteres</span>
          </div>
          <div className="flex-1 p-4">
            <label htmlFor="texto-origen" className="sr-only">Texto del reporte</label>
            <textarea
              id="texto-origen"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={'Expediente: 2026-GDL-00481\nFolio: 784512\nEmpresa: …\nTel: 33 1234 5678\nUbicación: …'}
              spellCheck={false}
              className="min-h-[340px] w-full resize-y rounded-md border border-slate-200 bg-white p-3 font-mono text-[13px] leading-relaxed text-slate-900 transition-colors duration-150 placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-800 lg:min-h-[460px]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 px-4 py-3">
            <Button variant="primary" onClick={process} disabled={!hasText}>
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Procesar
            </Button>
            <Button onClick={() => setText(SAMPLE_TEXT)}>
              <FileInput className="h-4 w-4" aria-hidden="true" />
              Cargar ejemplo
            </Button>
            <Button variant="ghost" onClick={clear} disabled={!hasText} className="ml-auto">
              <Eraser className="h-4 w-4" aria-hidden="true" />
              Limpiar
            </Button>
          </div>
        </section>

        {/* Previsualización */}
        <section className="flex flex-col rounded-lg border border-slate-200 bg-white" aria-label="Campos extraídos" aria-live="polite">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
            <h2 className="text-sm font-semibold text-slate-900">Campos extraídos</h2>
            {hasText && <ConfidenceChip value={parsed.confidence} />}
          </div>

          {!hasText ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 py-16 text-center">
              <Sparkles className="h-6 w-6 text-slate-300" aria-hidden="true" />
              <p className="text-sm font-semibold text-slate-900">Aún no hay texto</p>
              <p className="max-w-xs text-xs text-slate-500">Pega un reporte a la izquierda o carga el ejemplo para ver la extracción en tiempo real.</p>
            </div>
          ) : (
            <div className="flex-1 space-y-4 overflow-y-auto p-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FieldRow label="Expediente" htmlFor="f-expediente" confidence={parsed.fieldConfidence.expediente}>
                  <input id="f-expediente" className={`${INPUT_CLASS} font-mono`} value={draft.expediente} onChange={(e) => set('expediente', e.target.value)} />
                </FieldRow>
                <FieldRow label="Folio" htmlFor="f-folio" confidence={parsed.fieldConfidence.folio}>
                  <input id="f-folio" className={`${INPUT_CLASS} font-mono`} value={draft.folio} onChange={(e) => set('folio', e.target.value)} />
                </FieldRow>
              </div>

              <FieldRow label="Empresa" htmlFor="f-empresa" confidence={parsed.fieldConfidence.empresa}>
                <input id="f-empresa" className={INPUT_CLASS} value={draft.empresa} onChange={(e) => set('empresa', e.target.value)} />
                {empresaSug.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {empresaSug.map((s) => (
                      <Chip key={s} suggestion label={s} onClick={() => set('empresa', s)} />
                    ))}
                  </div>
                )}
              </FieldRow>

              <FieldRow label="Centro de trabajo" htmlFor="f-centro" confidence={parsed.fieldConfidence.centroTrabajo}>
                <input id="f-centro" className={INPUT_CLASS} value={draft.centroTrabajo} onChange={(e) => set('centroTrabajo', e.target.value)} />
                {centroSug.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {centroSug.map((s) => (
                      <Chip key={s} suggestion label={s} onClick={() => set('centroTrabajo', s)} />
                    ))}
                  </div>
                )}
              </FieldRow>

              <FieldRow label="Teléfonos" confidence={parsed.fieldConfidence.telefonos}>
                {draft.telefonos.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {draft.telefonos.map((t) => (
                      <Chip key={t} label={t} selected={draft.telefonosSel.includes(t)} onClick={() => set('telefonosSel', toggle(draft.telefonosSel, t))} />
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">Sin teléfonos de 10 dígitos en el texto.</p>
                )}
              </FieldRow>

              <FieldRow label="Ubicaciones" confidence={parsed.fieldConfidence.ubicaciones}>
                {draft.ubicaciones.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {draft.ubicaciones.map((u) => (
                      <Chip key={u} label={u} selected={draft.ubicacionesSel.includes(u)} onClick={() => set('ubicacionesSel', toggle(draft.ubicacionesSel, u))} />
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">Sin ubicaciones detectadas.</p>
                )}
                {ubicSug.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <p className="text-xs text-slate-400">De la memoria</p>
                    <div className="flex flex-wrap gap-1.5">
                      {ubicSug.map((s) => (
                        <Chip
                          key={s}
                          suggestion
                          label={s}
                          onClick={() => setDraft((d) => ({ ...d, ubicaciones: [...d.ubicaciones, s], ubicacionesSel: [...d.ubicacionesSel, s] }))}
                        />
                      ))}
                    </div>
                  </div>
                )}
                {draft.ubicacionesSel.length > 1 && (
                  <p className="pt-1 text-xs text-slate-500">La primera seleccionada será la ubicación principal del folio.</p>
                )}
              </FieldRow>
            </div>
          )}

          <div className="space-y-2 border-t border-slate-200 px-4 py-3">
            {error && (
              <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p>
            )}
            <div className="flex items-center justify-between gap-3">
              <p className="min-w-0 text-xs text-slate-500">
                {hasText && missing.length > 0 ? `Falta: ${missing.join(', ')}` : 'Se registrará como En proceso.'}
              </p>
              <Button variant="primary" onClick={confirm} disabled={!hasText || missing.length > 0 || saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Confirmar y crear folio
              </Button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
