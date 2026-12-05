const BASE = import.meta.env.VITE_API_URL || '/api';
const TOKEN = 'dipag.token';

export const token = {
  get: () => sessionStorage.getItem(TOKEN),
  set: (t: string) => sessionStorage.setItem(TOKEN, t),
  clear: () => sessionStorage.removeItem(TOKEN),
};

/** Se llama cuando la API rechaza la sesión. */
export let alExpirar = () => {};
export const definirAlExpirar = (fn: () => void) => (alExpirar = fn);

async function pedir(ruta: string, init: RequestInit = {}): Promise<Response> {
  const t = token.get();
  const res = await fetch(`${BASE}${ruta}`, {
    ...init,
    headers: {
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(t ? { Authorization: `Bearer ${t}` } : {}),
    },
  });
  if (!res.ok) {
    if (res.status === 401 && t) alExpirar();
    const cuerpo = (await res.json().catch(() => null)) as { message?: string | string[] } | null;
    const msg = cuerpo?.message;
    throw new Error(Array.isArray(msg) ? msg.join('. ') : (msg ?? `Error ${res.status}`));
  }
  return res;
}

// Solo en desarrollo: ?data=peor|uno|vacio cambia las respuestas por datos de peor caso (break-ui)
const ESCENARIO = import.meta.env.DEV ? new URLSearchParams(location.search).get('data') : null;

export const get = async <T,>(ruta: string): Promise<T> => {
  const datos: unknown = await (await pedir(ruta)).json();
  if (!ESCENARIO) return datos as T;
  const { aplicarEscenario } = await import('./peorCaso');
  return aplicarEscenario(ESCENARIO, ruta, datos) as T;
};

export const send = async <T,>(metodo: 'POST' | 'PUT' | 'PATCH', ruta: string, cuerpo: unknown) =>
  (await pedir(ruta, { method: metodo, body: JSON.stringify(cuerpo) })).json() as Promise<T>;

export async function descargar(ruta: string, nombre: string) {
  const blob = await (await pedir(ruta)).blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
