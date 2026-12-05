/** Selector de datos de prueba, solo en desarrollo (main.tsx lo monta con import.meta.env.DEV). */
const OPCIONES: [string | null, string][] = [
  [null, 'Demo'],
  ['peor', 'Peor caso'],
  ['uno', 'Uno'],
  ['vacio', 'Vacío'],
];

export function SelectorDatos() {
  const actual = new URLSearchParams(location.search).get('data');
  const elegir = (valor: string | null) => {
    const url = new URL(location.href);
    if (valor) url.searchParams.set('data', valor);
    else url.searchParams.delete('data');
    location.assign(url);
  };
  return (
    <div
      role="group"
      aria-label="Datos de prueba (solo desarrollo)"
      style={{ font: '12px system-ui, sans-serif' }}
      className="fixed bottom-3 left-1/2 z-[60] flex -translate-x-1/2 gap-0.5 rounded-full bg-slate-200 p-0.5 shadow"
    >
      {OPCIONES.map(([valor, texto]) => (
        <button
          key={texto}
          type="button"
          aria-pressed={actual === valor}
          onClick={() => elegir(valor)}
          className={`whitespace-nowrap rounded-full px-3 py-1 ${actual === valor ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
        >
          {texto}
        </button>
      ))}
    </div>
  );
}
