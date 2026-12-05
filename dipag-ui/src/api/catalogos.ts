import type { Empresa, EmpresaInput, Usuario, UsuarioInput } from '../types';
import { hasApi, request } from './http';
import { buildMockEmpresas, buildMockUsuarios } from './mockData';

/** CRUD genérico de un catálogo. `update` envía solo los campos modificados. */
export interface CatalogoApi<T extends { id: string }, I> {
  list(): Promise<T[]>;
  create(input: I): Promise<T>;
  update(id: string, input: Partial<I>): Promise<T>;
}

function httpCatalogo<T extends { id: string }, I>(ruta: string): CatalogoApi<T, I> {
  return {
    list: () => request<T[]>(ruta),
    create: (input) => request<T>(ruta, { method: 'POST', body: JSON.stringify(input) }),
    update: (id, input) => request<T>(`${ruta}/${id}`, { method: 'PATCH', body: JSON.stringify(input) }),
  };
}

const waitCat = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function mockCatalogo<T extends { id: string }, I>(
  seed: T[],
  toEntity: (input: I, id: string) => T,
  toPatch: (input: Partial<I>) => Partial<T>,
): CatalogoApi<T, I> {
  const store: T[] = [...seed];
  let n = seed.length;
  return {
    async list() {
      await waitCat(450);
      return [...store];
    },
    async create(input) {
      await waitCat(300);
      n += 1;
      const entity = toEntity(input, `n-${n}`);
      store.unshift(entity);
      return entity;
    },
    async update(id, input) {
      await waitCat(300);
      const i = store.findIndex((x) => x.id === id);
      if (i < 0) throw new Error('Registro no encontrado');
      store[i] = { ...store[i], ...toPatch(input) };
      return store[i];
    },
  };
}

/** Rutas del backend (NestJS): `/empresa` y `/usuario`, protegidas con @Roles('admin'). */
export const empresasApi: CatalogoApi<Empresa, EmpresaInput> = hasApi
  ? httpCatalogo<Empresa, EmpresaInput>('/empresa')
  : mockCatalogo<Empresa, EmpresaInput>(
      buildMockEmpresas(),
      (input, id) => ({ ...input, id }),
      (input) => input,
    );

export const usuariosApi: CatalogoApi<Usuario, UsuarioInput> = hasApi
  ? httpCatalogo<Usuario, UsuarioInput>('/usuario')
  : mockCatalogo<Usuario, UsuarioInput>(
      buildMockUsuarios(),
      (input, id) => {
        const { password, ...datos } = input;
        return { ...datos, id };
      },
      (input) => {
        const { password, ...datos } = input;
        return datos;
      },
    );
