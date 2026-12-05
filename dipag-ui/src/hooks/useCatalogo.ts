import { useCallback, useEffect, useState } from 'react';
import type { CatalogoApi } from '../api/catalogos';

export function useCatalogo<T extends { id: string }, I>(api: CatalogoApi<T, I>) {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await api.list());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cargar el catálogo');
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  const create = useCallback(
    async (input: I) => {
      const created = await api.create(input);
      setItems((prev) => [created, ...prev]);
      return created;
    },
    [api],
  );

  const update = useCallback(
    async (id: string, input: Partial<I>) => {
      const updated = await api.update(id, input);
      setItems((prev) => prev.map((x) => (x.id === id ? updated : x)));
      return updated;
    },
    [api],
  );

  return { items, loading, error, reload: load, create, update };
}
