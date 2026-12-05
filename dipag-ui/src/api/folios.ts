import type { Folio, FolioPatch, NewFolioInput } from '../types';
import { hasApi, request } from './http';
import { buildMockFolios } from './mockData';

/**
 * Contrato que consume la UI. Para conectar la API existente basta con
 * ajustar las rutas / el mapeo de campos en `httpFoliosApi`.
 */
export interface FoliosApi {
  list(): Promise<Folio[]>;
  create(input: NewFolioInput): Promise<Folio>;
  update(id: string, patch: FolioPatch): Promise<Folio>;
}

const httpFoliosApi: FoliosApi = {
  list: () => request<Folio[]>('/folios'),
  create: (input) => request<Folio>('/folios', { method: 'POST', body: JSON.stringify(input) }),
  update: (id, patch) => request<Folio>(`/folios/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }),
};

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function createMockApi(): FoliosApi {
  const store: Folio[] = buildMockFolios();
  let cadena = 9500;
  return {
    async list() {
      await wait(650);
      return [...store];
    },
    async create(input) {
      await wait(350);
      cadena += 1;
      const { textoOriginal, tags, ...datos } = input;
      const folio: Folio = {
        ...datos,
        id: `f-${input.folio}-${Date.now()}`,
        estado: 'en_proceso',
        creadoEn: new Date().toISOString(),
        ubicaciones: {
          domicilio: { direccion: input.ubicacion || 'Sin dirección', lat: null, lng: null },
          terminal: null,
          tecnico: null,
        },
        textoOriginal,
        cadenaId: cadena,
        tags,
      };
      store.unshift(folio);
      return folio;
    },
    async update(id, patch) {
      await wait(250);
      const i = store.findIndex((f) => f.id === id);
      if (i < 0) throw new Error('Folio no encontrado');
      store[i] = { ...store[i], ...patch };
      return store[i];
    },
  };
}

export const foliosApi: FoliosApi = hasApi ? httpFoliosApi : createMockApi();
